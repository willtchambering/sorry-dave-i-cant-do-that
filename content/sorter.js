/**
 * Claude Projects Sorter - Content Script v3
 * Sorts project cards on claude.ai/projects (0–9 then A–Z)
 *
 * DOM structure (confirmed from live page):
 *
 *   div.grid.gap-3.md:grid-cols-2   ← CONTAINER (the grid)
 *     div.h-full                    ← CARD WRAPPER  (what we move)
 *       div.relative.group.h-full
 *         a[href="/project/..."]    ← link
 *           div.font-base-bold.truncate  ← PROJECT NAME
 */
(function () {
  "use strict";

  let sortEnabled = true;
  let observer    = null;
  let sortTimeout = null;

  // ── 1. Comparator (0-9 before A-Z) ───────────────────────────
  function compareNames(a, b) {
    const an = a.trim().toLowerCase();
    const bn = b.trim().toLowerCase();
    const aNum = /^\d/.test(an);
    const bNum = /^\d/.test(bn);
    if (aNum && !bNum) return -1;
    if (!aNum && bNum) return  1;
    return an.localeCompare(bn, undefined, { numeric: true, sensitivity: "base" });
  }

  // ── 2. Find the grid container and card wrappers ──────────────
  function findCards() {
    // The grid has class "grid" and contains the project cards
    // Each card link has data-dd-action-name="project-cell"
    const links = Array.from(
      document.querySelectorAll('a[data-dd-action-name="project-cell"]')
    );

    if (links.length === 0) return null;

    // Each card wrapper is two levels up: a → div.relative.group → div.h-full
    // That div.h-full is a direct child of the grid container.
    const cards   = [];
    let container = null;

    for (const link of links) {
      // Walk up until we find the direct child of the grid
      let el = link;
      while (el && el.parentElement) {
        const parent = el.parentElement;
        // The grid container has "grid" in its classList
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

  // ── 3. Extract project name ───────────────────────────────────
  function getProjectName(card) {
    // Confirmed selector from live DOM
    const nameEl = card.querySelector('.font-base-bold.truncate');
    if (nameEl) return nameEl.textContent.trim();

    // Fallback: grab text from the project link, skip date text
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

  // ── 4. Sort ───────────────────────────────────────────────────
  function sortProjects(force = false, reverse = false) {
    if (!sortEnabled && !force) return;

    const result = findCards();
    if (!result) {
      console.log("[Claude Projects Sorter] Cards not found yet.");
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
      console.log("[Claude Projects Sorter] Already sorted.");
      return;
    }

    sorted.forEach(({ el }) => container.appendChild(el));

    console.log(
      `[Claude Projects Sorter] Sorted ${sorted.length} projects:`,
      sorted.map(i => `"${i.name}"`).join(", ")
    );
  }

  // ── 5. Diagnostic ─────────────────────────────────────────────
  window.__claudeSorterDiag = function () {
    console.log("=== Claude Projects Sorter Diagnostic ===");
    const links = Array.from(document.querySelectorAll('a[data-dd-action-name="project-cell"]'));
    console.log(`Project links found: ${links.length}`);
    const result = findCards();
    if (!result) { console.warn("findCards() → null"); return; }
    const { container, cards } = result;
    console.log("Container:", container.className.slice(0, 80));
    cards.forEach((c, i) => console.log(`  card[${i}]: "${getProjectName(c)}"`));
    console.log("=========================================");
  };

  // ── 6. Debounce + Observer ────────────────────────────────────
  function debounce(fn, ms) {
    return function (...args) {
      clearTimeout(sortTimeout);
      sortTimeout = setTimeout(() => fn.apply(this, args), ms);
    };
  }

  const debouncedSort = debounce(sortProjects, 400);

  function startObserver() {
    if (observer) return;
    observer = new MutationObserver(mutations => {
      if (mutations.some(m => m.type === "childList" && m.addedNodes.length > 0))
        debouncedSort();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function stopObserver() {
    if (observer) { observer.disconnect(); observer = null; }
  }

  // ── 7. SPA navigation ─────────────────────────────────────────
  function watchNavigation() {
    const wrap = orig => function (...args) {
      orig.apply(this, args);
      setTimeout(debouncedSort, 600);
    };
    history.pushState    = wrap(history.pushState.bind(history));
    history.replaceState = wrap(history.replaceState.bind(history));
    window.addEventListener("popstate", () => setTimeout(debouncedSort, 600));
  }

  // ── 8. Message bridge ─────────────────────────────────────────
  browser.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.type === "GET_STATUS") {
      sendResponse({ enabled: sortEnabled, url: window.location.href });
    } else if (msg.type === "SET_ENABLED") {
      sortEnabled = msg.enabled;
      browser.storage.local.set({ sortEnabled });
      if (sortEnabled) { startObserver(); sortProjects(); }
      else stopObserver();
      sendResponse({ ok: true });
    } else if (msg.type === "SORT_NOW") {
      sortProjects(true);
      sendResponse({ ok: true });
    } else if (msg.type === "REVERSE_SORT") {
      sortProjects(true, true);
      sendResponse({ ok: true });
    }
    return true;
  });

  // ── 9. Init ───────────────────────────────────────────────────
  browser.storage.local.get(["sortEnabled", "defaultAutoSort"]).then(data => {
    // If sortEnabled has never been explicitly set, fall back to defaultAutoSort preference
    if (data.sortEnabled === undefined) {
      sortEnabled = data.defaultAutoSort === true;
    } else {
      sortEnabled = data.sortEnabled === true;
    }
    if (sortEnabled) {
      startObserver();
      watchNavigation();
      setTimeout(sortProjects, 800);
      setTimeout(sortProjects, 2000);
      setTimeout(sortProjects, 4000);
    }
  });
})();
