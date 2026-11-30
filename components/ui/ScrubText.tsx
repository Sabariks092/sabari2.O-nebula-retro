"use client";

import { useEffect, useRef } from "react";
import styles from "./ScrubText.module.css";

/**
 * Paragraph whose words light up one by one as it scrolls through the viewport.
 * Words wrapped in *asterisks* are emphasised.
 */
export default function ScrubText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const words = text.split(" ");

  useEffect(() => {
    const el = ref.current!;
    const spans = Array.from(el.querySelectorAll<HTMLElement>("span"));
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the paragraph top hits 85% of the viewport, 1 when its bottom reaches 45%
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.4)));
      const lit = p * spans.length;
      spans.forEach((s, i) => s.classList.toggle(styles.on, i < lit));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [text]);

  return (
    <p ref={ref} className={`${styles.scrub} ${className ?? ""}`}>
      {words.map((w, i) => {
        const em = /^\*.*\*[.,:;]?$/.test(w);
        const clean = w.replace(/\*/g, "");
        return (
          <span key={i} className={em ? styles.em : undefined}>
            {clean}{" "}
          </span>
        );
      })}
    </p>
  );
}
