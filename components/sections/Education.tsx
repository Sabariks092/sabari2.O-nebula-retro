import type { PortfolioView, SectionHead } from "@/lib/view";
import Em from "@/components/ui/Em";
import styles from "./Education.module.css";

export default function Education({ head, education }: { head: SectionHead; education: PortfolioView["education"] }) {
  return (
    <section id="education" className="sec" data-scene="education">
      <div className="wrap">
        <header className="sec-head">
          <p className="kick" data-reveal>
            {head.kicker}
          </p>
          <h2 className="h-l" data-reveal style={{ "--d": 1 } as React.CSSProperties}>
            <Em text={head.heading} />
          </h2>
        </header>

        <div className={styles.grid}>
          {education.featured.map((d) => (
            <article key={d.title + d.period} className={`glass ${styles.degree}`} data-reveal>
              <p className={styles.meta}>
                <span>{d.period}</span>
                {d.score && <b>{d.score}</b>}
              </p>
              <h3 className={styles.title}>{d.title}</h3>
              <p className={styles.school}>
                <Logo src={d.logo} />
                {d.institution}
              </p>
              {d.text && <p className={styles.text}>{d.text}</p>}
            </article>
          ))}

          <ul className={styles.list}>
            {education.rest.map((s, i) => (
              <li key={s.title + s.period} className={`glass ${styles.row}`} data-reveal style={{ "--d": i + 1 } as React.CSSProperties}>
                <p className={styles.meta}>
                  <span>{s.period}</span>
                  {s.score && <b>{s.score}</b>}
                </p>
                <h3 className={styles.course}>{s.title}</h3>
                <p className={styles.school}>
                  <Logo src={s.logo} />
                  {s.institution}
                </p>
                {s.text && <p className={styles.text}>{s.text}</p>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Logo({ src }: { src?: string | null }) {
  if (!src) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={styles.logo} src={src.replace("/image/upload/", "/image/upload/c_fit,w_64,h_64,q_auto,f_auto/")} alt="" loading="lazy" />;
}
