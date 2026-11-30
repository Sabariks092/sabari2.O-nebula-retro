"use client";

import { useEffect, useState } from "react";
import type { PortfolioView } from "@/lib/view";
import ThemeToggle from "@/components/theme/ThemeToggle";
import styles from "./Header.module.css";

export default function Header({ site }: { site: PortfolioView["site"] }) {
  const [active, setActive] = useState("#top");
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  // highlight the section currently in view
  useEffect(() => {
    const ids = site.nav.map((n) => n.href.slice(1));
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
      const mid = window.innerHeight * 0.4;
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= mid) current = id;
      }
      setActive(`#${current}`);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [site.nav]);

  useEffect(() => {
    document.documentElement.classList.toggle("menu-open", open);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <header className={`${styles.top} ${scrolled ? styles.scrolled : ""}`}>
        <a className={styles.brand} href="#top" aria-label={`${site.name}, back to top`}>
          <span className={styles.mark}>{site.initials}</span>
          <span className={styles.name}>{site.firstName}</span>
        </a>

        <nav className={styles.nav} aria-label="Sections">
          {site.nav.map((n) => (
            <a key={n.href} href={n.href} className={active === n.href ? styles.on : undefined} aria-current={active === n.href ? "true" : undefined}>
              {n.label}
            </a>
          ))}
        </nav>

        <div className={styles.end}>
          <ThemeToggle />
          <a className={`btn solid ${styles.cta}`} href="#contact">
            Let&apos;s talk <i>→</i>
          </a>
          <button
            type="button"
            className={styles.menu}
            aria-expanded={open}
            aria-controls="m-nav"
            onClick={() => setOpen((o) => !o)}
          >
            <span />
            <span />
            <b className="sr">Menu</b>
          </button>
        </div>
      </header>

      <div id="m-nav" className={`${styles.sheet} ${open ? styles.sheetOpen : ""}`} aria-hidden={!open}>
        <nav aria-label="Sections">
          {site.nav.map((n, i) => (
            <a key={n.href} href={n.href} onClick={() => setOpen(false)} style={{ "--i": i } as React.CSSProperties} tabIndex={open ? 0 : -1}>
              <small>{String(i + 1).padStart(2, "0")}</small>
              {n.label}
            </a>
          ))}
        </nav>
        <p className={styles.sheetLinks}>
          {site.socials.map((s) => (
            <a key={s.href} href={s.href} target="_blank" rel="noopener noreferrer" tabIndex={open ? 0 : -1}>
              {s.label}
            </a>
          ))}
        </p>
      </div>
    </>
  );
}
