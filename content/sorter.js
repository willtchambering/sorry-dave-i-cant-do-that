/**
 * Claude Projects Sorter - Content Script v2
 * Sorts project cards on claude.ai/projects (0–9 then A–Z)
 */
(function () {
  "use strict";

  let sortEnabled = true;
  let observer = null;
  let sortTimeout = null;

  // ─────────────────────────────────────────────────────────────
  // 1. SORT COMPARATOR  (0-9 before A-Z, case-insensitive)
  // ─────────────────────────────────────────────────────────────
  function compareNames(a, b) {
    const an = a.trim().toLowerCase();
    const bn = b.trim().toLowerCase();
    const aNum = /^\d/.test(an);
    const bNum = /^\d/.test(bn);
    if (aNum && !bNum) return -1;
    if (!aNum && bNum) return 1;
    return an.localeCompare(bn, undefined, { numeric: true, sensitivity: "base" });
  }

  // ─────────────────────────────────────────────────────────────
  // 2. FIND PROJECT CARDS
  //
  // Strategy: find every <a href="/project/..."> link, then walk
  // UP the DOM to find the card element that is a direct child of
  // the shared grid/list container.
  // ─────────────────────────────────────────────────────────────
  function findCards() {
    const links = Array.from(document.querySelectorAll('a[href^="/project/"]'));
    if (links.length === 0) return null;

    // Count how many project-link ancestor chains pass through each element.
    const hitCount = new Map();
    links.forEach(link => {
      let el = link;
      while (el && el !== document.body) {
        hitCount.set(el, (hitCount.get(el) || 0) + 1);
        el = el.parentElement;
      }
    });

    // The container is the deepest element that is an ancestor of ALL links.
    // "Deepest" = highest depth in the DOM tree.
    let bestContainer = null;
    let bestDepth = -1;
    const total = links.length;

    hitCount.forEach((count, el) => {
      if (count < total) return; // must contain every link
      // Measure depth
      let depth = 0;
      let p = el;
      while (p) { depth++; p = p.parentElement; }
      if (depth > bestDepth) {
        bestDepth = depth;
        bestContainer = el;
      }
    });

    if (!bestContainer) return null;

    // Direct children of bestContainer that are ancestors of project links
    const cardSet = new Set();
    links.forEach(link => {
      let el = link;
      while (el && el.parentElement !== bestContainer) {
        el = el.parentElement;
      }
      if (el && el.parentElement === bestContainer) cardSet.add(el);
    });

    const cards = Array.from(cardSet);
    if (cards.length < 2) return null;

    return { container: bestContainer, cards };
  }

  // ─────────────────────────────────────────────────────────────
  // 3. EXTRACT PROJECT NAME FROM A CARD
  // ─────────────────────────────────────────────────────────────
  function getProjectName(card) {
    const link = card.querySelector('a[href^="/project/"]') || card;

    // Gather all text node content in document order
    const texts = [];
    const walker = document.createTreeWalker(link, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const t = node.textContent.trim();
      if (t.length > 0) texts.push(t);
    }

    if (texts.length === 0) return card.textContent.trim();

    // Filter out relative date strings
    const dateLike = /^(\d+\s*(min|hour|day|week|month|year|s|m|h|d|ago)|just now|today|yesterday|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i;
    const meaningful = texts.filter(t => !dateLike.test(t) && t.length > 1);

    if (meaningful.length === 0) return texts[0];

    // Return the longest non-date text chunk — most likely the project title
    return meaningful.reduce((a, b) => (b.length > a.length ? b : a));
  }

  // ─────────────────────────────────────────────────────────────
  // 4. SORT
  // ─────────────────────────────────────────────────────────────
  function sortProjects() {
    if (!sortEnabled) return;

    const result = findCards();
    if (!result) {
      console.log("[Claude Projects Sorter] No project cards found yet.");
      return;
    }

    const { container, cards } = result;
    const items = cards.map(el => ({ el, name: getProjectName(el) }));
    const sorted = [...items].sort((a, b) => compareNames(a.name, b.name));

    const alreadySorted = items.every((item, i) => item.el === sorted[i].el);
    if (alreadySorted) {
      console.log("[Claude Projects Sorter] Already sorted.");
      return;
    }

    // Re-append in sorted order — moves nodes, keeps event listeners intact
    sorted.forEach(({ el }) => container.appendChild(el));

    console.log(
      `[Claude Projects Sorter] Sorted ${sorted.length} projects:`,
      sorted.map(i => `"${i.name}"`).join(", ")
    );
  }

  // ─────────────────────────────────────────────────────────────
  // 5. DIAGNOSTIC  — open browser console and run:
  //    window.__claudeSorterDiag()
  // ─────────────────────────────────────────────────────────────
  window.__claudeSorterDiag = function () {
    const links = Array.from(document.querySelectorAll('a[href^="/project/"]'));
    console.log(`=== Claude Projects Sorter Diagnostic ===`);
    console.log(`Project links found: ${links.length}`);
    links.forEach((l, i) => {
      console.log(`  link[${i}]: href="${l.getAttribute("href")}" | text="${l.textContent.trim().slice(0, 80)}"`);
    });

    const result = findCards();
    if (!result) {
      console.warn("findCards() → null. Could not determine container.");
      return;
    }
    const { container, cards } = result;
    console.log("Shared container:", container.tagName, container.className.slice(0, 80));
    console.log(`Cards (${cards.length}):`);
    cards.forEach((c, i) => {
      console.log(`  card[${i}]: name="${getProjectName(c)}" | tag=${c.tagName} | class="${c.className.slice(0, 60)}"`);
    });
    console.log(`=========================================`);
  };

  // ─────────────────────────────────────────────────────────────
  // 6. OBSERVER + DEBOUNCE
  // ─────────────────────────────────────────────────────────────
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
      const relevant = mutations.some(m => m.type === "childList" && m.addedNodes.length > 0);
      if (relevant) debouncedSort();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function stopObserver() {
    if (observer) { observer.disconnect(); observer = null; }
  }

  // ─────────────────────────────────────────────────────────────
  // 7. SPA NAVIGATION WATCH
  // ─────────────────────────────────────────────────────────────
  function watchNavigation() {
    const wrap = orig => function (...args) {
      orig.apply(this, args);
      setTimeout(debouncedSort, 600);
    };
    history.pushState    = wrap(history.pushState.bind(history));
    history.replaceState = wrap(history.replaceState.bind(history));
    window.addEventListener("popstate", () => setTimeout(debouncedSort, 600));
  }

  // ─────────────────────────────────────────────────────────────
  // 8. MESSAGE BRIDGE  (popup ↔ content script)
  // ─────────────────────────────────────────────────────────────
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
      sortProjects();
      sendResponse({ ok: true });
    }
    return true;
  });

  // ─────────────────────────────────────────────────────────────
  // 9. INIT
  // ─────────────────────────────────────────────────────────────
  browser.storage.local.get("sortEnabled").then(data => {
    sortEnabled = data.sortEnabled !== false;
    if (sortEnabled) {
      startObserver();
      watchNavigation();
      // Staggered attempts to handle React's delayed rendering
      setTimeout(sortProjects, 800);
      setTimeout(sortProjects, 2000);
      setTimeout(sortProjects, 4000);
    }
  });
})();
