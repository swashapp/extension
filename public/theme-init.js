// Sets the theme before the first paint. A classic script in <head> runs
// before the page renders, so dark pages never flash light first. Module
// scripts are deferred, which caused that flash.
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
    document.documentElement.style.colorScheme = theme;
  } catch (e) {
    console.error("Error setting theme:", e);
  }
})();
