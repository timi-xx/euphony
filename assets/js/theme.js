/* Runs in <head> so the right colours are set before the page is drawn. */
(function () {
  var t = null;
  try { t = JSON.parse(localStorage.getItem("euphony.theme")); } catch (e) {}
  if (t !== "light" && t !== "dark") t = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  document.documentElement.dataset.theme = t;
})();
