"use client";

import { useEffect, useState } from "react";
import { THEMES, THEME_EVENT, Theme, getTheme, setTheme } from "./theme";
import styles from "./ThemeToggle.module.css";

/** Two-option switch between the original theme and the Retro Pixel theme. */
export default function ThemeToggle() {
  const [theme, setLocal] = useState<Theme>("nebula");

  useEffect(() => {
    setLocal(getTheme());
    const on = (e: Event) => setLocal((e as CustomEvent<Theme>).detail);
    window.addEventListener(THEME_EVENT, on);
    return () => window.removeEventListener(THEME_EVENT, on);
  }, []);

  return (
    <div className={styles.toggle} role="radiogroup" aria-label="Theme">
      {THEMES.map((t) => (
        <button
          key={t.id}
          type="button"
          role="radio"
          aria-checked={theme === t.id}
          className={theme === t.id ? styles.on : undefined}
          onClick={() => setTheme(t.id)}
        >
          <i className={styles[t.id]} aria-hidden="true" />
          {t.label}
        </button>
      ))}
    </div>
  );
}
