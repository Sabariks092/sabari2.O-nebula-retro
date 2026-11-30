import type { PortfolioView } from "@/lib/view";
import Em from "@/components/ui/Em";
import ContactForm from "./ContactForm";
import styles from "./Contact.module.css";

export default function Contact({ contact, site }: { contact: PortfolioView["contact"]; site: PortfolioView["site"] }) {
  const direct = [
    ...(site.email ? [{ label: "Email", value: site.email, href: `mailto:${site.email}` }] : []),
    ...(site.phone ? [{ label: site.whatsapp ? "Phone" : "Phone or WhatsApp", value: site.phone, href: `tel:${site.phone.replace(/\s+/g, "")}` }] : []),
    ...(site.whatsapp ? [{ label: "WhatsApp", value: site.whatsapp, href: `https://wa.me/${site.whatsapp.replace(/\D+/g, "")}` }] : []),
    ...(site.resume ? [{ label: site.resume.label, value: "View / download", href: site.resume.href }] : []),
    ...site.socials.map((s) => ({ label: s.label, value: s.href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""), href: s.href })),
  ];

  return (
    <section id="contact" className="sec" data-scene="contact">
      <div className={`wrap ${styles.grid}`}>
        <div>
          <p className="kick" data-reveal>
            {contact.kicker}
          </p>
          <h2 className="h-l" data-reveal style={{ "--d": 1 } as React.CSSProperties}>
            <Em text={contact.heading} />
          </h2>
          <p className="lead" data-reveal style={{ "--d": 2 } as React.CSSProperties}>
            {contact.intro}
          </p>

          <div className={styles.direct} data-reveal style={{ "--d": 3 } as React.CSSProperties}>
            <p className={styles.dh}>{contact.directHeading}</p>
            <ul>
              {direct.map((d) => (
                <li key={d.href}>
                  <a href={d.href} target={d.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
                    <small>{d.label}</small>
                    <span>{d.value}</span>
                    <i aria-hidden="true">↗</i>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <ContactForm contact={contact} />
      </div>
    </section>
  );
}
