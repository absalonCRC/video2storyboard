const STORAGE_KEY = "v2s-theme";

function resolveTheme() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
}

function updateToggleState(button, theme) {
  if (!button) return;
  const isDark = theme === "dark";
  button.setAttribute("aria-checked", String(isDark));
  button.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
}

export function initTheme(toggleButton) {
  let theme = resolveTheme();
  applyTheme(theme);
  updateToggleState(toggleButton, theme);

  toggleButton?.addEventListener("click", () => {
    theme = theme === "dark" ? "light" : "dark";
    localStorage.setItem(STORAGE_KEY, theme);
    applyTheme(theme);
    updateToggleState(toggleButton, theme);
  });

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (event) => {
    if (localStorage.getItem(STORAGE_KEY)) return;
    theme = event.matches ? "dark" : "light";
    applyTheme(theme);
    updateToggleState(toggleButton, theme);
  });
}

export function getCurrentTheme() {
  return document.documentElement.dataset.theme || resolveTheme();
}

export function toggleThemeForTest() {
  const current = getCurrentTheme();
  const next = current === "dark" ? "light" : "dark";
  localStorage.setItem(STORAGE_KEY, next);
  document.documentElement.dataset.theme = next;
  return next;
}
