"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ViewProject } from "@/lib/view";
import styles from "./WorkDetail.module.css";

const KIND_LABEL: Record<string, string> = {
  personal: "Personal project",
  professional: "Professional work",
  freelance: "Freelance",
  academic: "Academic",
  "open-source": "Open source",
};

/** Cloudinary renditions; other URLs pass through untouched. */
const sized = (url: string, t: string) => url.replace("/image/upload/", `/image/upload/${t}/`);

/**
 * "Details" button + dialog with everything entered for a work in the admin panel:
 * long description, highlights, screenshots, company/role/dates, stack and links.
 */
export default function WorkDetail({
  project: p,
  className,
  label = "Details",
}: {
  project: ViewProject;
  className?: string;
  label?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [shot, setShot] = useState(0);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    document.documentElement.classList.toggle("is-modal", open);
    return () => document.documentElement.classList.remove("is-modal");
  }, [open]);

  const shots = p.screenshots;
  const cur = shots[Math.min(shot, shots.length - 1)];
  const meta = [
    KIND_LABEL[p.kind] ?? p.kind,
    p.category,
    p.period,
    p.status,
  ].filter(Boolean);

  return (
    <>
      <button type="button" className={className ?? styles.trigger} onClick={() => { setShot(0); setOpen(true); }}>
        {label} <span aria-hidden="true">+</span>
      </button>

      {/* portalled to <body>: a <dialog> isn't allowed inside the <p> the button sits in */}
      {open &&
        createPortal(
      <dialog
        ref={ref}
        className={styles.dialog}
        aria-labelledby={`wd-${p.slug}`}
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        style={{ "--wd-accent": p.accent } as React.CSSProperties}
      >
        {(
          <div className={`glass ${styles.box}`}>
            <button type="button" className={styles.close} onClick={() => setOpen(false)} aria-label="Close">
              ×
            </button>

            <p className={styles.meta}>
              {meta.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </p>
            <h2 id={`wd-${p.slug}`} className={styles.title}>
              {p.title}
            </h2>
            {(p.company || p.role) && (
              <p className={styles.org}>
                {p.companyLogo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className={styles.orgLogo} src={p.companyLogo.replace("/image/upload/", "/image/upload/c_fit,w_64,h_64,q_auto,f_auto/")} alt="" loading="lazy" />
                )}
                {p.role}
                {p.role && p.company && " · "}
                {p.company &&
                  (p.companyUrl ? (
                    <a href={p.companyUrl} target="_blank" rel="noopener noreferrer">
                      {p.company} ↗
                    </a>
                  ) : (
                    p.company
                  ))}
              </p>
            )}

            {cur && (
              <figure className={styles.figure}>
                <a href={cur.url} target="_blank" rel="noopener noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={sized(cur.url, "c_limit,w_1400,q_auto,f_auto")} alt={cur.caption || `${p.title} screenshot`} />
                </a>
                {cur.caption && <figcaption>{cur.caption}</figcaption>}
              </figure>
            )}
            {shots.length > 1 && (
              <ul className={styles.thumbs}>
                {shots.map((s, i) => (
                  <li key={s.url}>
                    <button type="button" aria-label={`Screenshot ${i + 1}`} aria-current={i === shot ? "true" : undefined} onClick={() => setShot(i)}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={sized(s.url, "c_fill,w_160,h_100,q_auto,f_auto")} alt="" loading="lazy" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <p className={styles.summary}>{p.summary}</p>
            {p.description &&
              p.description
                .split(/\n{2,}/)
                .map((para, i) => (
                  <p key={i} className={styles.desc}>
                    {para}
                  </p>
                ))}

            {p.highlights.length > 0 && (
              <>
                <h3 className={styles.h}>Highlights</h3>
                <ul className={styles.highlights}>
                  {p.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </>
            )}

            {p.tags.length > 0 && (
              <>
                <h3 className={styles.h}>Built with</h3>
                <ul className={styles.tags}>
                  {p.tags.map((t) => (
                    <li key={t} className="tag">
                      {t}
                    </li>
                  ))}
                </ul>
              </>
            )}

            {p.links.length > 0 && (
              <p className={styles.links}>
                {p.links.map((l, i) => (
                  <a key={l.href} className={`btn ${i === 0 ? "solid" : ""}`} href={l.href} target="_blank" rel="noopener noreferrer">
                    {l.label} <i>↗</i>
                  </a>
                ))}
              </p>
            )}
          </div>
        )}
      </dialog>,
          document.body,
        )}
    </>
  );
}
