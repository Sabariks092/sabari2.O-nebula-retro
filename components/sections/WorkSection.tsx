"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { hasDetails, type SectionHead, type ViewProject } from "@/lib/view";
import Em from "@/components/ui/Em";
import WorkDetail from "./WorkDetail";
import { worldStore } from "@/components/world/store";
import styles from "./WorkSection.module.css";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Scroll distance (in viewport heights) spent on each project. */
const PER_CARD_VH = 70;

/** Small Cloudinary rendition for thumbnails (other URLs pass through). */
const thumb = (url: string) => url.replace("/image/upload/", "/image/upload/c_fill,w_160,h_100,q_auto,f_auto/");

/**
 * Pinned Work carousel. While the section scrolls past, the 3D card ring around the
 * globe turns so each project steps to the front one by one; this panel mirrors it.
 */
export default function WorkSection({ head, projects }: { head: SectionHead; projects: ViewProject[] }) {
  const N = projects.length;
  const sectionRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);

  useEffect(() => {
    const el = sectionRef.current!;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = Math.max(1, el.offsetHeight - vh);
      const p = clamp(-r.top / total, 0, 1);

      // hold on each card, then glide to the next: "one by one"
      const raw = p * (N - 1);
      const i = Math.min(N - 2, Math.floor(raw));
      const index = N > 1 ? i + smooth(0.3, 0.7, raw - i) : 0;

      // engaged while the pinned stage covers the viewport
      const engage = smooth(vh * 0.6, 0, r.top) * smooth(0, vh * 0.6, r.bottom - vh * 0.4);

      worldStore.work.index = index;
      worldStore.work.engage = engage;

      const a = Math.round(index);
      if (a !== activeRef.current) {
        activeRef.current = a;
        setActive(a);
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      worldStore.work.engage = 0;
    };
  }, [N]);

  /** Scroll so that project i sits at the front of the ring. */
  const goTo = useCallback(
    (i: number) => {
      const el = sectionRef.current!;
      const total = el.offsetHeight - window.innerHeight;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const target = top + (clamp(i, 0, N - 1) / Math.max(1, N - 1)) * total;
      window.scrollTo({ top: target, behavior: "smooth" });
    },
    [N],
  );

  // drag on the stage turns the orbit (by scrolling the page)
  const drag = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return; // touch users just scroll
    drag.current = { x: e.clientX, y: window.scrollY };
    (e.target as Element).setPointerCapture(e.pointerId);
    document.documentElement.classList.add("is-drag");
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const perCardPx = (PER_CARD_VH / 100) * window.innerHeight;
    const dx = e.clientX - drag.current.x;
    window.scrollTo({ top: drag.current.y - (dx / 260) * perCardPx });
  };
  const onPointerUp = () => {
    if (!drag.current) return;
    drag.current = null;
    document.documentElement.classList.remove("is-drag");
    goTo(Math.round(worldStore.work.index));
  };

  const p = projects[active];

  return (
    <section
      ref={sectionRef}
      id="work"
      className={styles.work}
      data-scene="work"
      style={{ height: `${(N - 1) * PER_CARD_VH + 100}vh` }}
    >
      <div className={styles.stage}>
        <div
          className={styles.drag}
          data-cursor="View"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onDoubleClick={() => p.links[0] && window.open(p.links[0].href, "_blank", "noopener")}
          aria-hidden="true"
        />

        <div className={`wrap ${styles.inner}`}>
          <article className={styles.panel}>
            <p className="kick">
              {head.kicker} · {String(N).padStart(2, "0")}
            </p>
            <h2 className={styles.heading}>
              <Em text={head.heading} />
            </h2>
            {head.lead && <p className={styles.intro}>{head.lead}</p>}

            <div key={p.slug} className={styles.project}>
              <p className={styles.meta}>
                {String(active + 1).padStart(2, "0")} / {String(N).padStart(2, "0")} · {p.category}
                {p.status && <span className={styles.status}>{p.status}</span>}
              </p>
              {(p.kind === "professional" || p.kind === "freelance" || p.role || p.period) && (
                <p className={styles.org}>
                  {p.company && (
                    <>
                      {p.companyLogo && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img className={styles.orgLogo} src={p.companyLogo.replace("/image/upload/", "/image/upload/c_fit,w_64,h_64,q_auto,f_auto/")} alt="" loading="lazy" />
                      )}
                      {p.kind === "freelance" ? "Freelance for " : "At "}
                      {p.companyUrl ? (
                        <a href={p.companyUrl} target="_blank" rel="noopener noreferrer">
                          {p.company}
                        </a>
                      ) : (
                        p.company
                      )}
                    </>
                  )}
                  {[p.role, p.period].filter(Boolean).map((x) => (
                    <span key={x}>{x}</span>
                  ))}
                </p>
              )}
              <h3 className={styles.title}>{p.title}</h3>
              <p className={styles.summary}>{p.summary}</p>
              <ul className={styles.tags}>
                {p.tags.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              {p.screenshots.length > 1 && (
                <ul className={styles.shots}>
                  {p.screenshots.slice(0, 5).map((s) => (
                    <li key={s.url}>
                      <a href={s.url} target="_blank" rel="noopener noreferrer" title={s.caption ?? undefined}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={thumb(s.url)} alt={s.caption || `${p.title} screenshot`} loading="lazy" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              {(p.links.length > 0 || hasDetails(p)) && (
                <p className={styles.ctas}>
                  {p.links.map((l, i) =>
                    i === 0 ? (
                      <a key={l.href} className={styles.visit} href={l.href} target="_blank" rel="noopener noreferrer">
                        {l.label} <i>↗</i>
                      </a>
                    ) : (
                      <a key={l.href} className="link-arrow" href={l.href} target="_blank" rel="noopener noreferrer">
                        {l.label} <span aria-hidden="true">→</span>
                      </a>
                    ),
                  )}
                  {hasDetails(p) && <WorkDetail project={p} />}
                </p>
              )}
            </div>

            <footer className={styles.nav}>
              <button type="button" aria-label="Previous project" onClick={() => goTo(active - 1)} disabled={active === 0}>
                ←
              </button>
              <span>
                {String(active + 1).padStart(2, "0")} / {String(N).padStart(2, "0")}
              </span>
              <button type="button" aria-label="Next project" onClick={() => goTo(active + 1)} disabled={active === N - 1}>
                →
              </button>
              <b className={styles.big} aria-hidden="true">
                {String(active + 1).padStart(2, "0")}
              </b>
            </footer>
          </article>
        </div>

        <div className={styles.index}>
          <p className={styles.hint}>Scroll or drag to turn the orbit</p>
          <ol>
            {projects.map((pr, i) => (
              <li key={pr.slug}>
                <button
                  type="button"
                  className={i === active ? styles.on : undefined}
                  aria-current={i === active ? "true" : undefined}
                  onClick={() => goTo(i)}
                >
                  <small>{String(i + 1).padStart(2, "0")}</small> {pr.title}
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
