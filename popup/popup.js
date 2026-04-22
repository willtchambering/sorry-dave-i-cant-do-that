(async () => {
  const toggle    = document.getElementById("toggleSwitch");
  const sortBtn    = document.getElementById("sortNowBtn");
  const reverseBtn = document.getElementById("reverseSortBtn");
  const statusBar = document.getElementById("statusBar");
  const statusDot = document.getElementById("statusDot");
  const statusTxt = document.getElementById("statusText");
  const footer    = document.getElementById("footerNote");
  const settingsBtn = document.getElementById("settingsBtn");

  // Open settings page
  settingsBtn.addEventListener("click", () => {
    browser.tabs.create({ url: browser.runtime.getURL("settings/settings.html") });
    window.close();
  });

  function setStatus(state) {
    statusBar.className = "status-bar";
    switch (state) {
      case "active":
        statusBar.classList.add("active");
        statusTxt.textContent = "Active on this page";
        break;
      case "wrong-page":
        statusBar.classList.add("wrong-page");
        statusTxt.textContent = "Not on claude.ai/projects";
        break;
      case "disabled":
        statusTxt.textContent = "Auto-sort disabled";
        break;
      default:
        statusTxt.textContent = "Checking…";
    }
  }

  // Query the active tab
  let [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  const isClaudePage = tab?.url?.includes("claude.ai");

  if (!isClaudePage) {
    setStatus("wrong-page");
    footer.textContent = "Open claude.ai/projects to use";
    sortBtn.disabled = true;
    reverseBtn.disabled = true;
    toggle.disabled = true;

    // Still load saved pref
    const data = await browser.storage.local.get(["sortEnabled", "defaultAutoSort"]);
    toggle.checked = data.sortEnabled !== undefined ? data.sortEnabled === true : data.defaultAutoSort === true;
    return;
  }

  // Communicate with content script
  async function send(msg) {
    try {
      return await browser.tabs.sendMessage(tab.id, msg);
    } catch (e) {
      console.warn("[Popup] Could not reach content script:", e);
      return null;
    }
  }

  // Get current status
  const status = await send({ type: "GET_STATUS" });

  if (!status) {
    setStatus("wrong-page");
    footer.textContent = "Reload the page to activate";
    sortBtn.disabled = true;
    reverseBtn.disabled = true;
    toggle.disabled = true;

    const data = await browser.storage.local.get(["sortEnabled", "defaultAutoSort"]);
    toggle.checked = data.sortEnabled !== undefined ? data.sortEnabled === true : data.defaultAutoSort === true;
    return;
  }

  toggle.checked = status.enabled;
  setStatus(status.enabled ? "active" : "disabled");

  const isProjectsPage = status.url?.includes("/projects") ||
                         status.url === "https://claude.ai/";
  if (!isProjectsPage) {
    footer.textContent = "Navigate to claude.ai/projects";
  } else {
    footer.textContent = "Sorting on claude.ai/projects ✓";
  }

  // Toggle handler
  toggle.addEventListener("change", async () => {
    const enabled = toggle.checked;
    await send({ type: "SET_ENABLED", enabled });
    setStatus(enabled ? "active" : "disabled");
  });

  // Helper to animate a button during sort
  function animateBtn(btn, label, icon) {
    btn.textContent = "Sorting…";
    btn.disabled = true;
    setTimeout(() => {
      btn.innerHTML = `${icon} ${label}`;
      btn.disabled = false;
    }, 600);
  }

  const iconAZ = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M2 4h12M2 8h8M2 12h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M12 10l2 2-2 2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;

  const iconZA = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M2 4h12M2 8h8M2 12h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M14 10l-2 2 2 2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;

  sortBtn.addEventListener("click", async () => {
    await send({ type: "SORT_NOW" });
    animateBtn(sortBtn, "A → Z", iconAZ);
  });

  reverseBtn.addEventListener("click", async () => {
    await send({ type: "REVERSE_SORT" });
    animateBtn(reverseBtn, "Z → A", iconZA);
  });
})();
