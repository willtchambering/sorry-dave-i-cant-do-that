/**
 * Claude Projects Sorter — Content Script
 * Sorts project cards on claude.ai/projects (0–9 then A–Z)
 */
(function () {
  "use strict";

  // Cross-browser API shim (Firefox uses `browser`, Chrome/Edge use `chrome`)
  const ext = (typeof browser !== "undefined") ? browser : chrome;

  let sortEnabled = true;
  let sortTimeout = null;
  let observer    = null;
  // Debug flag, loaded from storage. Gate all console output behind this.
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
  function getProjectName(card) {
    const nameEl = card.querySelector(".font-base-bold.truncate");
    if (nameEl) return nameEl.textContent.trim();

    const link = card.querySelector('a[data-dd-action-name="project-cell"]');
    if (!link) return card.textContent.trim();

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
      return;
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
      return;
    }

    sorted.forEach(({ el }) => container.appendChild(el));
    log(`Sorted ${sorted.length} projects`, debugMode ? sorted.map(i => i.name) : "");
  }

  // ── 5. Debounce + Observer ─────────────────────────────────────
  function debounce(fn, ms) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), ms);
    };
  }

  const debouncedSort = debounce(sortProjects, 400);

  function startObserver() {
    if (observer) return;
    log("observer: started");
    observer = new MutationObserver(mutations => {
      if (mutations.some(m => m.addedNodes.length > 0)) {
        log("observer: mutation detected");
        debouncedSort();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function stopObserver() {
    if (observer) { observer.disconnect(); observer = null; log("observer: stopped"); }
  }

  // ── 6. SPA navigation ──────────────────────────────────────────
  function watchNavigation() {
    log("navigation watcher: installed");
    const wrap = orig => function (...args) {
      orig.apply(this, args);
      log("navigation: pushState/replaceState");
      setTimeout(debouncedSort, 600);
    };
    history.pushState    = wrap(history.pushState.bind(history));
    history.replaceState = wrap(history.replaceState.bind(history));
    window.addEventListener("popstate", () => {
      log("navigation: popstate");
      setTimeout(debouncedSort, 600);
    });
  }

  // ── 7. Message bridge ──────────────────────────────────────────
  // Validate every incoming message: type must be a known string,
  // and only accept messages from our own extension.
  const VALID_TYPES = new Set(["GET_STATUS", "SET_ENABLED", "SORT_NOW", "REVERSE_SORT", "SET_DEBUG"]);

  ext.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    // Reject messages not from our own extension
    if (sender.id !== ext.runtime.id) { warn("rejected message from", sender.id); return false; }
    // Reject malformed messages
    if (!msg || typeof msg !== "object" || !VALID_TYPES.has(msg.type)) {
      warn("rejected malformed message:", msg);
      return false;
    }
    log("message received:", msg.type);

    if (msg.type === "GET_STATUS") {
      sendResponse({ enabled: sortEnabled, url: window.location.href });
    } else if (msg.type === "SET_ENABLED") {
      sortEnabled = msg.enabled === true;
      ext.storage.local.set({ sortEnabled });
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
      // Always emit this line unconditionally so user can confirm toggle worked
      console.log("[Claude Projects Sorter] debug mode:", debugMode ? "ON" : "OFF");
      sendResponse({ ok: true });
    }
    return true;
  });

  // ── 8. Init ────────────────────────────────────────────────────
  ext.storage.local.get(["sortEnabled", "debugMode"]).then(data => {
    debugMode = data.debugMode === true;
    sortEnabled = data.sortEnabled === true;
    log("init — sortEnabled:", sortEnabled, "debugMode:", debugMode);

    // One-time cleanup of deprecated preference (removed in 1.2.1)
    ext.storage.local.remove("defaultAutoSort").catch(() => {});

    if (sortEnabled) {
      startObserver();
      watchNavigation();
      setTimeout(sortProjects, 800);
      setTimeout(sortProjects, 2000);
      setTimeout(sortProjects, 4000);
    }
  });
})();
