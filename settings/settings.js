(() => {
  "use strict";

  // Current year in copyright line
  document.getElementById("year").textContent = new Date().getFullYear();

  // Close button
  document.getElementById("backBtn").addEventListener("click", () => {
    window.close();
  });
})();
