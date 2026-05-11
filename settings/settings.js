(async () => {
  "use strict";

  // Cross-browser API shim
  const ext = (typeof browser !== "undefined") ? browser : chrome;

  // Current year in copyright line
  document.getElementById("year").textContent = new Date().getFullYear();

  // Close button
  document.getElementById("backBtn").addEventListener("click", () => {
    window.close();
  });

  // ── Debug Mode toggle ──
  const debugToggle = document.getElementById("debugToggle");
  const debugBadge  = document.getElementById("debugBadge");

  function updateBadge(on) {
    debugBadge.hidden = !on;
  }

  // Load current value
  const data = await ext.storage.local.get("debugMode");
  const isOn = data.debugMode === true;
  debugToggle.checked = isOn;
  updateBadge(isOn);

  // Broadcast a debug-state change to every claude.ai tab so the
  // content scripts update immediately, no reload required.
  async function broadcastDebug(enabled) {
    try {
      const tabs = await ext.tabs.query({ url: "https://claude.ai/*" });
      await Promise.all(tabs.map(t =>
        ext.tabs.sendMessage(t.id, { type: "SET_DEBUG", enabled })
          .catch(() => { /* tab may not have content script yet — ignore */ })
      ));
    } catch (_) {
      // Lacking "tabs" permission or other failure — storage update still succeeds
    }
  }

  debugToggle.addEventListener("change", async () => {
    const enabled = debugToggle.checked === true;
    await ext.storage.local.set({ debugMode: enabled });
    updateBadge(enabled);
    await broadcastDebug(enabled);
  });
})();
