import type { PortfolioView } from "@/lib/view";
import ScrubText from "@/components/ui/ScrubText";
import styles from "./About.module.css";

export default function About({ about, site }: { about: PortfolioView["about"]; site: PortfolioView["site"] }) {
  const last = about.heading.length - 1;
  return (
    <section id="about" className="sec" data-scene="about">
      <div className={`wrap ${styles.grid}`}>
        <div>
          <p className="kick" data-reveal>
            {about.kicker}
          </p>
          <h2 className="h-xl" data-reveal style={{ "--d": 1 } as React.CSSProperties}>
            {about.heading.map((line, i) => (
              <span key={i} className={styles.line}>
                {i === last ? <em>{line}</em> : line}
              </span>
            ))}
          </h2>
        </div>

        <div className={`glass ${styles.card}`} data-reveal style={{ "--d": 2 } as React.CSSProperties}>
          <header className={styles.head}>
            {site.avatar ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={`${styles.mono} ${styles.avatar}`} src={site.avatar.replace("/image/upload/", "/image/upload/c_fill,g_face,w_120,h_120,q_auto,f_auto/")} alt={site.name} />
              </>
            ) : (
              <span className={styles.mono}>{site.initials}</span>
            )}
            <div>
              <p className={styles.who}>{site.name}</p>
              <p className={styles.role}>
                {site.role} · {site.location}
              </p>
            </div>
          </header>

          <div className={styles.text}>
            {about.paragraphs.map((p, i) => (
              <ScrubText key={i} text={p} />
            ))}
          </div>

          <p className={styles.links}>
            {[...site.socials, ...(site.resume ? [site.resume] : [])].map((s) => (
              <a key={s.href} className="link-arrow" href={s.href} target="_blank" rel="noopener noreferrer">
                {s.label} <span aria-hidden="true">↗</span>
              </a>
            ))}
          </p>
        </div>
      </div>
    </section>
  );
}
