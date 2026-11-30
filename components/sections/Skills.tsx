import type { PortfolioView, SectionHead } from "@/lib/view";
import Em from "@/components/ui/Em";
import styles from "./Skills.module.css";

const LEVELS = ["Beginner", "Familiar", "Comfortable", "Advanced", "Expert"];

export default function Skills({ head, skills, marquee }: { head: SectionHead; skills: PortfolioView["skills"]; marquee: string[] }) {
  return (
    <section id="skills" className={`sec ${styles.skills}`} data-scene="toolkit">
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

        <ul className={styles.grid}>
          {skills.map((s, i) => (
            <li key={s.area} className={`glass ${styles.card}`} data-reveal style={{ "--d": i % 3 } as React.CSSProperties}>
              <p className={styles.area}>
                <span>{String(i + 1).padStart(2, "0")}</span> {s.area}
              </p>
              <ul className={styles.tools}>
                {s.items.map((t) => (
                  <li
                    key={t.name}
                    className={`tag ${styles.tool}`}
                    title={[t.level ? `${LEVELS[t.level - 1]}` : "", t.years ? `${t.years}+ yr${t.years === 1 ? "" : "s"}` : ""].filter(Boolean).join(" · ") || undefined}
                  >
                    {t.icon && (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={t.icon.replace("/image/upload/", "/image/upload/c_fit,w_40,h_40,q_auto,f_auto/")} alt="" loading="lazy" />
                      </>
                    )}
                    {t.name}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.band} aria-hidden="true">
        <div className={styles.track}>
          {[0, 1].map((k) => (
            <span key={k}>
              {marquee.map((m) => (
                <span key={m + k}>
                  <b>{m}</b>
                  <i>✦</i>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
