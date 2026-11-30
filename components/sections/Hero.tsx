import type { PortfolioView } from "@/lib/view";
import styles from "./Hero.module.css";

/** Splits text into per-letter spans for the intro animation. */
function Letters({ text, offset = 0 }: { text: string; offset?: number }) {
  let i = offset;
  return (
    <>
      {text.split(" ").map((word, w) => (
        <span key={w} className={styles.wd}>
          {[...word].map((ch) => (
            <span key={i} className={styles.ch} style={{ "--i": i++ } as React.CSSProperties}>
              {ch}
            </span>
          ))}
        </span>
      ))}
    </>
  );
}

export default function Hero({ hero, availability }: { hero: PortfolioView["hero"]; availability: PortfolioView["site"]["availability"] }) {
  const [first, rest] = hero.name;
  return (
    <section id="top" className={`sec ${styles.hero}`} data-scene="hero">
      <div className="wrap">
        <h1 className={styles.h} aria-label={`${hero.hi} ${hero.name.join(" ")}`}>
          <span className={styles.hi} aria-hidden="true">
            {hero.hi}
          </span>
          <span className={styles.name} aria-hidden="true">
            <Letters text={first} />
          </span>
          <span className={`${styles.name} ${styles.name2}`} aria-hidden="true">
            <Letters text={rest} offset={first.length} />
          </span>
        </h1>

        <p className={styles.tagline}>{hero.tagline}</p>

        <p className={styles.ctas}>
          {hero.ctas.map((c) => (
            <a key={c.href} className={`btn ${c.solid ? "solid" : ""}`} href={c.href}
              {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              {c.label} <i>→</i>
            </a>
          ))}
        </p>

        <p className={styles.where}>
          {availability.open && availability.text && <span className={styles.avail}>{availability.text}</span>}
          {hero.where}
        </p>
      </div>

      <a className={styles.cue} href="#about" aria-label="Scroll to About">
        <span>Scroll</span>
        <i />
      </a>
    </section>
  );
}
