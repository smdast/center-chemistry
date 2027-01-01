// Set the theme before the first paint, including on the privacy page.
(() => {
  const key = "chem.appearance.v1";
  const media = matchMedia("(prefers-color-scheme: dark)");
  const root = document.documentElement;
  function apply() {
    let mode = "auto";
    try {
      mode = localStorage.getItem(key) || mode;
    } catch {}
    if (!["light", "dark"].includes(mode)) mode = "auto";
    root.dataset.appearance = mode;
    const dark = mode === "auto" ? media.matches : mode === "dark";
    root.dataset.theme = dark ? "dark" : "light";
    root.style.colorScheme = root.dataset.theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? "#171a19" : "#f6f8f7";
  }
  apply();
  media.addEventListener("change", apply);
  window.addEventListener("pageshow", apply);
  window.addEventListener("storage", apply);
  window.addEventListener("appearance", apply);
})();
