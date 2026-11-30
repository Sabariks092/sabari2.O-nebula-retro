import { hasDetails, type PortfolioView, type SectionHead } from "@/lib/view";
import Em from "@/components/ui/Em";
import WorkDetail from "./WorkDetail";
import styles from "./MoreWork.module.css";

export default function MoreWork({ head, archive }: { head: SectionHead; archive: PortfolioView["archive"] }) {
  return (
    <section id="more-work" className="sec" data-scene="services">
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

        <div className={styles.groups}>
          {archive.map((g) => (
            <div key={g.heading} className={`glass ${styles.group}`} data-reveal>
              <h3 className={styles.gh}>
                {g.heading} <span>{String(g.items.length).padStart(2, "0")}</span>
              </h3>
              <ul className={styles.rows}>
                {g.items.map((it) => (
                  <li key={it.title} className={styles.row}>
                    <p className={styles.title}>{it.title}</p>
                    <p className={styles.what}>{it.what}</p>
                    <p className={styles.stack}>{it.stack}</p>
                    <p className={styles.links}>
                      {it.links.map((l) => (
                        <a key={l.href} className="link-arrow" href={l.href} target="_blank" rel="noopener noreferrer">
                          {l.label} <span aria-hidden="true">↗</span>
                        </a>
                      ))}
                      {hasDetails(it.project) && <WorkDetail project={it.project} />}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
