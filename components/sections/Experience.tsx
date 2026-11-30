import type { PortfolioView, SectionHead } from "@/lib/view";
import Em from "@/components/ui/Em";
import styles from "./Experience.module.css";

export default function Experience({ head, jobs, recognition }: { head: SectionHead; jobs: PortfolioView["jobs"]; recognition: PortfolioView["recognition"] }) {
  return (
    <section id="experience" className="sec" data-scene="experience">
      <div className="wrap">
        <header className="sec-head">
          <p className="kick" data-reveal>
            {head.kicker}
          </p>
          <h2 className="h-l" data-reveal style={{ "--d": 1 } as React.CSSProperties}>
            <Em text={head.heading} />
          </h2>
          {head.lead && (
            <p className="lead" data-reveal style={{ "--d": 2 } as React.CSSProperties}>
              {head.lead}
            </p>
          )}
        </header>

        <ol className={styles.timeline}>
          {jobs.map((j) => (
            <li key={j.company + j.period} className={styles.item} data-reveal>
              <div className={styles.when}>
                <time>{j.period}</time>
                <span>{j.place}</span>
              </div>
              <i className={`${styles.dot} ${j.current ? styles.now : ""}`} aria-hidden="true" />
              <article className={`glass ${styles.card}`}>
                <h3 className={styles.role}>
                  {j.role}
                  {j.current && <span className={styles.badge}>Current</span>}
                </h3>
                <p className={styles.company}>
                  {j.logo && (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className={styles.logo} src={j.logo.replace("/image/upload/", "/image/upload/c_fit,w_64,h_64,q_auto,f_auto/")} alt="" loading="lazy" />
                    </>
                  )}
                  {j.companyUrl ? (
                    <a href={j.companyUrl} target="_blank" rel="noopener noreferrer">
                      {j.company}
                    </a>
                  ) : (
                    j.company
                  )}
                  {[j.employmentType, j.workMode].filter(Boolean).length > 0 && (
                    <span className={styles.type}> · {[j.employmentType, j.workMode].filter(Boolean).join(" · ")}</span>
                  )}
                </p>
                <p className={styles.summary}>{j.summary}</p>
                <ul className={styles.points}>
                  {j.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                {j.skills.length > 0 && (
                  <ul className={styles.skills}>
                    {j.skills.map((s) => (
                      <li key={s} className="tag">
                        {s}
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            </li>
          ))}
        </ol>

        {recognition.text && (
        <aside className={`glass ${styles.award}`} data-reveal>
          <span className={styles.star} aria-hidden="true">
            ★
          </span>
          <div>
            <p className="kick">{recognition.heading}</p>
            <p className={styles.awardText}>{recognition.text}</p>
          </div>
        </aside>
        )}
      </div>
    </section>
  );
}
