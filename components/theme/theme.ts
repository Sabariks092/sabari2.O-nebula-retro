/**
 * Site themes. "nebula" is the original look; "retro" is the Retro Pixel / Neon Green theme.
 * The active theme lives on <html data-theme="...">; CSS and the WebGL world both read it.
 */
export type Theme = "nebula" | "retro";

export const THEMES: { id: Theme; label: string }[] = [
  { id: "nebula", label: "Nebula" },
  { id: "retro", label: "Retro" },
];

const KEY = "theme";
export const THEME_EVENT = "themechange";

export function getTheme(): Theme {
  if (typeof document === "undefined") return "nebula";
  return document.documentElement.dataset.theme === "retro" ? "retro" : "nebula";
}

export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "retro" ? "#FFF2B8" : "#030412");
  try {
    localStorage.setItem(KEY, theme);
  } catch {}
  window.dispatchEvent(new CustomEvent<Theme>(THEME_EVENT, { detail: theme }));
}

/** Inline <head> script: applies the saved theme before first paint (no flash). */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${KEY}");document.documentElement.dataset.theme=t==="retro"?"retro":"nebula";}catch(e){document.documentElement.dataset.theme="nebula";}})();`;
