import type { PortfolioView } from "@/lib/view";
import styles from "./Footer.module.css";

export default function Footer({ site, footer }: { site: PortfolioView["site"]; footer: PortfolioView["footer"] }) {
  return (
    <footer className={styles.foot} data-scene="contact">
      <div className="wrap">
        <div className={styles.cols}>
          <div>
            <p className={styles.brand}>{site.name}</p>
            <p className={styles.sub}>
              {site.role}
              <br />
              {site.location}
            </p>
          </div>
          <nav aria-label="Footer">
            <p className={styles.h}>Pages</p>
            <ul>
              {site.nav.map((n) => (
                <li key={n.href}>
                  <a href={n.href}>{n.label}</a>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <p className={styles.h}>Elsewhere</p>
            <ul>
              {site.socials.map((s) => (
                <li key={s.href}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer">
                    {s.label}
                  </a>
                </li>
              ))}
              {site.resume && (
                <li>
                  <a href={site.resume.href} target="_blank" rel="noopener noreferrer">
                    {site.resume.label}
                  </a>
                </li>
              )}
              {site.email && (
                <li>
                  <a href={`mailto:${site.email}`}>{site.email}</a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className={styles.bottom}>
          <p>{footer.line}</p>
          <p>© {new Date().getFullYear()} {site.name}</p>
        </div>
      </div>

      <p className={styles.giant} aria-hidden="true">
        {site.firstName}
      </p>
    </footer>
  );
}
