/**
 * Claude Projects Sorter — Content Script
 * Sorts project cards on claude.ai/projects (0–9 then A–Z)
 *
 * Path-gating (Option A): this script is strictly silent when the
 * current pathname is not /projects. No observer, no retry loop, no
 * storage reads beyond the initial path check. A full page reload
 * re-evaluates the path.
 *
 * TRADEOFF: if the user navigates from another claude.ai page INTO
 * /projects via in-SPA navigation (no reload), auto-sort will not
 * engage until the page is reloaded.
 */
(function () {
  "use strict";

  // Cross-browser API shim
  const ext = (typeof browser !== "undefined") ? browser : chrome;

  // ── Path gate ──────────────────────────────────────────────────
  // Strict silence if not on /projects.
  function isOnProjectsPage() {
    return window.location.pathname === "/projects"
        || window.location.pathname.startsWith("/projects/");
  }

  if (!isOnProjectsPage()) return;

  // ── Runtime state ──────────────────────────────────────────────
  let sortEnabled = true;
  let observer    = null;
  let debugMode   = false;

  const log  = (...args) => { if (debugMode) console.log("[Claude Projects Sorter]", ...args); };
  const warn = (...args) => { if (debugMode) console.warn("[Claude Projects Sorter]", ...args); };

  // ── 1. Comparator (0-9 before A-Z) ─────────────────────────────
  function compareNames(a, b) {
    const an = a.trim().toLowerCase();
    const bn = b.trim().toLowerCase();
    const aNum = /^\d/.test(an);
    const bNum = /^\d/.test(bn);
    if (aNum && !bNum) return -1;
    if (!aNum && bNum) return  1;
    return an.localeCompare(bn, undefined, { numeric: true, sensitivity: "base" });
  }

  // ── 2. Find the grid container and card wrappers ───────────────
  function findCards() {
    const links = Array.from(
      document.querySelectorAll('a[data-dd-action-name="project-cell"]')
    );
    if (links.length === 0) return null;

    const cards   = [];
    let container = null;

    for (const link of links) {
      let el = link;
      while (el && el.parentElement) {
        const parent = el.parentElement;
        if (parent.classList.contains("grid")) {
          container = parent;
          cards.push(el);
          break;
        }
        el = parent;
      }
    }

    if (!container || cards.length < 2) return null;
    return { container, cards };
  }

  // ── 3. Extract project name ────────────────────────────────────
  //
  // Strategy (in priority order):
  //   1. Current selector — Claude's title element classes (May 2026+)
  //   2. Legacy selector — pre-May-2026 class names
  //   3. Structural fallback — first child div of the link
  //   4. Text-walk fallback — longest non-date text node (last resort)
  //
  // Multiple paths keep us resilient against Claude's frequent CSS churn.
  function getProjectName(card) {
    const link = card.querySelector('a[data-dd-action-name="project-cell"]') || card;

    // (1) Current title selector (May 2026+)
    let nameEl = link.querySelector(".truncate.text-body.font-medium");
    if (nameEl) return nameEl.textContent.trim();

    // (2) Legacy title selector (pre-May 2026)
    nameEl = link.querySelector(".font-base-bold.truncate");
    if (nameEl) return nameEl.textContent.trim();

    // (3) Structural fallback — the title is the first <div> with truncate
    // inside the link's first wrapper. Most resilient to class renames.
    nameEl = link.querySelector("div.truncate");
    if (nameEl) return nameEl.textContent.trim();

    // (4) Last resort: longest non-date text node in the link
    const dateLike = /^(\d+\s*(min|hour|day|week|month|year|s|m|h|d)|just now|today|yesterday|updated|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i;
    const walker = document.createTreeWalker(link, NodeFilter.SHOW_TEXT);
    const texts  = [];
    let node;
    while ((node = walker.nextNode())) {
      const t = node.textContent.trim();
      if (t.length > 1 && !dateLike.test(t)) texts.push(t);
    }
    return texts.length ? texts.reduce((a, b) => b.length > a.length ? b : a) : link.textContent.trim();
  }

  // ── 4. Sort ────────────────────────────────────────────────────
  function sortProjects(force = false, reverse = false) {
    if (!sortEnabled && !force) return;

    const result = findCards();
    if (!result) {
      log("Cards not found yet.");
      return false;
    }

    const { container, cards } = result;
    const items  = cards.map(el => ({ el, name: getProjectName(el) }));
    const sorted = [...items].sort((a, b) => {
      const cmp = compareNames(a.name, b.name);
      return reverse ? -cmp : cmp;
    });

    const alreadySorted = items.every((item, i) => item.el === sorted[i].el);
    if (alreadySorted) {
      log("Already sorted.");
      return true;
    }

    sorted.forEach(({ el }) => container.appendChild(el));
    log(`Sorted ${sorted.length} projects`, debugMode ? sorted.map(i => i.name) : "");
    return true;
  }

  // ── 5. Retry-until-found (replaces triple-setTimeout) ──────────
  // Polls until cards are found or we hit max attempts, with
  // gentle backoff. Stops polling the moment cards appear.
  function retrySort() {
    const delays = [200, 400, 800, 1200, 2000]; // ~4.6s total
    let idx = 0;
    const attempt = () => {
      if (sortProjects()) {
        log("retrySort: succeeded on attempt", idx + 1);
        return;
      }
      idx++;
      if (idx < delays.length) {
        setTimeout(attempt, delays[idx]);
      } else {
        log("retrySort: gave up after", delays.length, "attempts");
      }
    };
    setTimeout(attempt, delays[0]);
  }

  // ── 6. Debounce ────────────────────────────────────────────────
  function debounce(fn, ms) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), ms);
    };
  }

  const debouncedSort = debounce(sortProjects, 400);

  // ── 7. Observer (scoped to <main>, falls back to body) ─────────
  function startObserver() {
    if (observer) return;
    const target = document.querySelector("main") || document.body;
    log("observer: starting on", target.tagName);
    observer = new MutationObserver(mutations => {
      if (mutations.some(m => m.addedNodes.length > 0)) {
        log("observer: mutation detected");
        debouncedSort();
      }
    });
    observer.observe(target, { childList: true, subtree: true });
  }

  function stopObserver() {
    if (observer) { observer.disconnect(); observer = null; log("observer: stopped"); }
  }

  // ── 8. Message bridge ──────────────────────────────────────────
  // Validate every incoming message: type must be a known string,
  // and only accept messages from our own extension.
  const VALID_TYPES = new Set(["GET_STATUS", "SET_ENABLED", "SORT_NOW", "REVERSE_SORT", "SET_DEBUG"]);

  ext.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (sender.id !== ext.runtime.id) { warn("rejected message from", sender.id); return false; }
    if (!msg || typeof msg !== "object" || !VALID_TYPES.has(msg.type)) {
      warn("rejected malformed message:", msg);
      return false;
    }
    log("message received:", msg.type);

    if (msg.type === "GET_STATUS") {
      sendResponse({ enabled: sortEnabled, url: window.location.href });
    } else if (msg.type === "SET_ENABLED") {
      // Popup owns storage writes — we only update the in-memory flag
      // and start/stop the observer accordingly.
      sortEnabled = msg.enabled === true;
      if (sortEnabled) { startObserver(); sortProjects(); }
      else stopObserver();
      sendResponse({ ok: true });
    } else if (msg.type === "SORT_NOW") {
      sortProjects(true, false);
      sendResponse({ ok: true });
    } else if (msg.type === "REVERSE_SORT") {
      sortProjects(true, true);
      sendResponse({ ok: true });
    } else if (msg.type === "SET_DEBUG") {
      debugMode = msg.enabled === true;
      console.log("[Claude Projects Sorter] debug mode:", debugMode ? "ON" : "OFF");
      sendResponse({ ok: true });
    }
    return true;
  });

  // ── 9. Init ────────────────────────────────────────────────────
  ext.storage.local.get(["sortEnabled", "debugMode"]).then(data => {
    debugMode   = data.debugMode === true;
    sortEnabled = data.sortEnabled === true;
    log("init — path:", window.location.pathname, "| sortEnabled:", sortEnabled, "| debugMode:", debugMode);

    // One-time cleanup of deprecated preference (removed in 1.2.1)
    ext.storage.local.remove("defaultAutoSort").catch(() => {});

    if (sortEnabled) {
      startObserver();
      retrySort();
    }
  });
})();
