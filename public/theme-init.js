// Sets the theme before the first paint. A classic script in <head> runs
// before the page renders, so dark pages never flash light first. Module
// scripts are deferred, which caused that flash. It does not set
// color-scheme: Chrome then paints iframes (the ad) with an opaque canvas.
(function () {
  try {
    var stored = localStorage.getItem("theme");
    var theme =
      stored === "light" || stored === "dark"
        ? stored
        : window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
    document.documentElement.setAttribute("data-theme", theme);
  } catch (e) {
    console.error("Error setting theme:", e);
  }
})();
