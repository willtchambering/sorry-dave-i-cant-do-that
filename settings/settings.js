(async () => {
  // Set current year in copyright
  document.getElementById("year").textContent = new Date().getFullYear();

  const defaultAutoSortToggle = document.getElementById("defaultAutoSort");

  // Load saved preference
  const data = await browser.storage.local.get("defaultAutoSort");
  defaultAutoSortToggle.checked = data.defaultAutoSort === true;

  // Save on change
  defaultAutoSortToggle.addEventListener("change", () => {
    browser.storage.local.set({ defaultAutoSort: defaultAutoSortToggle.checked });
  });

  // Back button — closes the settings tab/window
  document.getElementById("backBtn").addEventListener("click", () => {
    window.close();
  });
})();
