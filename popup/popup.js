(async () => {
  "use strict";

  // Cross-browser API shim
  const ext = (typeof browser !== "undefined") ? browser : chrome;

  // Debug logging (gated behind storage.debugMode)
  let debugMode = false;
  const dlog  = (...a) => { if (debugMode) console.log("[Claude Projects Sorter:popup]", ...a); };
  const dwarn = (...a) => { if (debugMode) console.warn("[Claude Projects Sorter:popup]", ...a); };

  // Read debug flag before anything else
  try {
    const d = await ext.storage.local.get("debugMode");
    debugMode = d.debugMode === true;
  } catch (_) { /* ignore */ }
  dlog("popup opened");

  // Show debug badge if debug mode is on
  const debugBadge = document.getElementById("debugBadge");
  if (debugBadge) debugBadge.hidden = !debugMode;

  const toggle      = document.getElementById("toggleSwitch");
  const sortBtn     = document.getElementById("sortNowBtn");
  const reverseBtn  = document.getElementById("reverseSortBtn");
  const statusBar   = document.getElementById("statusBar");
  const statusTxt   = document.getElementById("statusText");
  const footer      = document.getElementById("footerNote");
  const settingsBtn = document.getElementById("settingsBtn");

  // ── SVG icons built as DOM nodes (never innerHTML user-influenced data) ──
  function makeIcon(paths) {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("fill", "none");
    paths.forEach(d => {
      const p = document.createElementNS(svgNS, "path");
      p.setAttribute("d", d);
      p.setAttribute("stroke", "currentColor");
      p.setAttribute("stroke-width", "1.8");
      p.setAttribute("stroke-linecap", "round");
      p.setAttribute("stroke-linejoin", "round");
      svg.appendChild(p);
    });
    return svg;
  }

  const ICON_AZ_PATHS = [
    "M2 4h12M2 8h8M2 12h10",
    "M12 10l2 2-2 2"
  ];
  const ICON_ZA_PATHS = [
    "M2 4h12M2 8h8M2 12h10",
    "M14 10l-2 2 2 2"
  ];

  // Rebuild a button's inner content from trusted values only
  function renderBtn(btn, iconPaths, label) {
    btn.textContent = ""; // clear
    btn.appendChild(makeIcon(iconPaths));
    btn.appendChild(document.createTextNode(" " + label));
  }

  // ── Settings button ──
  settingsBtn.addEventListener("click", () => {
    ext.tabs.create({ url: ext.runtime.getURL("settings/settings.html") });
    window.close();
  });

  // ── Status UI ──
  function setStatus(state) {
    statusBar.className = "status-bar";
    switch (state) {
      case "active":
        statusBar.classList.add("active");
        statusTxt.textContent = "Auto-Sort On";
        break;
      case "disabled":
        statusTxt.textContent = "Auto-Sort Off";
        break;
      case "unreachable":
        statusBar.classList.add("wrong-page");
        statusTxt.textContent = "Reload page to activate";
        break;
      default:
        statusTxt.textContent = "Checking…";
    }
  }

  // ── Tab + content script communication ──
  const [tab] = await ext.tabs.query({ active: true, currentWindow: true });
  const isClaudePage = tab?.url?.startsWith("https://claude.ai/");

  async function send(msg) {
    dlog("→ send", msg.type);
    try {
      const r = await ext.tabs.sendMessage(tab.id, msg);
      dlog("← response", r);
      return r;
    } catch (e) {
      dwarn("could not reach content script:", e.message || e);
      return null;
    }
  }

  // Reads the persisted toggle state into the UI. Off-page this is the
  // primary source of truth; on-page it's the safety net before we hear
  // from the content script.
  async function loadStoredToggleState() {
    const data = await ext.storage.local.get("sortEnabled");
    toggle.checked = data.sortEnabled === true;
  }

  // Saves the toggle state directly to storage — no content script needed.
  // The content script reads from storage on init, so this is picked up
  // automatically the next time /projects loads (Option A behaviour).
  async function saveToggle(enabled) {
    await ext.storage.local.set({ sortEnabled: enabled });
    dlog("sortEnabled saved:", enabled);
  }

  // Sets up the popup for an "off-page" context (not on /projects).
  // The toggle still works — it writes directly to storage and the
  // content script will pick it up next time /projects loads.
  // Sort buttons stay disabled since they need the content script.
  async function setupOffPage(footerHint) {
    sortBtn.disabled = true;
    reverseBtn.disabled = true;
    await loadStoredToggleState();
    setStatus(toggle.checked ? "active" : "disabled");
    footer.textContent = footerHint;

    toggle.addEventListener("change", async () => {
      await saveToggle(toggle.checked);
      setStatus(toggle.checked ? "active" : "disabled");
      footer.textContent = footerHint;
    });
  }

  if (!isClaudePage) {
    await setupOffPage("Setting saved — visit claude.ai/projects to sort");
    return;
  }

  // Claude.ai but not /projects? Content script is silent there (by design).
  let pathname = "";
  try { pathname = new URL(tab.url).pathname; } catch (_) {}
  const isOnProjectsPath = pathname === "/projects" || pathname.startsWith("/projects/");
  if (!isOnProjectsPath) {
    await setupOffPage("Setting saved — visit claude.ai/projects to sort");
    return;
  }

  const status = await send({ type: "GET_STATUS" });
  if (!status) {
    setStatus("unreachable");
    footer.textContent = "Reload the page to activate";
    sortBtn.disabled = true;
    reverseBtn.disabled = true;
    toggle.disabled = true;
    await loadStoredToggleState();
    return;
  }

  // Disable manual sort buttons while auto-sort is on (since the page
  // will just re-sort anyway, making manual buttons meaningless)
  function syncManualButtons(autoSortOn) {
    sortBtn.disabled    = autoSortOn;
    reverseBtn.disabled = autoSortOn;
    sortBtn.title    = autoSortOn ? "Disabled while auto-sort is on" : "Sort A → Z";
    reverseBtn.title = autoSortOn ? "Disabled while auto-sort is on" : "Sort Z → A";
  }

  toggle.checked = status.enabled;
  setStatus(status.enabled ? "active" : "disabled");
  syncManualButtons(status.enabled);

  footer.textContent = status.enabled
    ? "Sorting on claude.ai/projects"
    : "Manual sort available";

  // ── Toggle handler (on /projects — also notifies content script) ──
  toggle.addEventListener("change", async () => {
    const enabled = toggle.checked;
    await saveToggle(enabled);
    await send({ type: "SET_ENABLED", enabled });
    setStatus(enabled ? "active" : "disabled");
    syncManualButtons(enabled);
    footer.textContent = enabled
      ? "Sorting on claude.ai/projects"
      : "Manual sort available";
  });

  // ── Sort button animation (safe, no innerHTML) ──
  function animateBtn(btn, iconPaths, label) {
    const prevDisabled = btn.disabled;
    btn.textContent = "Sorting…";
    btn.disabled = true;
    setTimeout(() => {
      // Guard: popup may have closed; do nothing if button no longer in DOM
      if (!btn.isConnected) return;
      renderBtn(btn, iconPaths, label);
      btn.disabled = prevDisabled;
    }, 600);
  }

  sortBtn.addEventListener("click", async () => {
    await send({ type: "SORT_NOW" });
    animateBtn(sortBtn, ICON_AZ_PATHS, "A → Z");
  });

  reverseBtn.addEventListener("click", async () => {
    await send({ type: "REVERSE_SORT" });
    animateBtn(reverseBtn, ICON_ZA_PATHS, "Z → A");
  });
})();
