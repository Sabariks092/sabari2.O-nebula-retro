"use client";

import { useState } from "react";
import type { PortfolioView } from "@/lib/view";
import styles from "./Contact.module.css";

type State = "idle" | "sending" | "sent" | "failed";

export default function ContactForm({ contact }: { contact: PortfolioView["contact"] }) {
  const [state, setState] = useState<State>("idle");
  /** every label, placeholder and topic comes from the admin panel (Profile → Contact form) */
  const f = contact.form;
  const topics = contact.topics.length ? contact.topics : ["Something else"];

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    setState("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      setState("sent");
    } catch {
      setState("failed");
    }
  }

  return (
    <form className={`glass ${styles.form}`} onSubmit={onSubmit} data-reveal style={{ "--d": 1 } as React.CSSProperties}>
      <div className={styles.row2}>
        <label className={styles.fld}>
          <span>
            {f.nameLabel} <b aria-hidden="true">*</b>
          </span>
          <input name="name" required autoComplete="name" placeholder={f.namePlaceholder} maxLength={120} />
        </label>
        <label className={styles.fld}>
          <span>
            {f.emailLabel} <b aria-hidden="true">*</b>
          </span>
          <input name="email" type="email" required autoComplete="email" placeholder={f.emailPlaceholder} maxLength={200} />
        </label>
      </div>

      <div className={styles.row2}>
        <label className={styles.fld}>
          <span>
            {f.phoneLabel} <small>(optional)</small>
          </span>
          <input name="phone" type="tel" autoComplete="tel" placeholder={f.phonePlaceholder} maxLength={40} />
        </label>
        <label className={styles.fld}>
          <span>{f.topicLabel}</span>
          <select name="type" defaultValue={topics[0]}>
            {topics.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
      </div>

      <label className={styles.fld}>
        <span>
          {f.messageLabel} <b aria-hidden="true">*</b>
        </span>
        <textarea name="message" required rows={5} placeholder={f.messagePlaceholder} maxLength={5000} />
      </label>

      {/* spam trap: real people never see or fill this */}
      <input className={styles.trap} name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" />

      <div className={styles.submitRow}>
        <button className="btn solid" type="submit" disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : contact.button} <i>→</i>
        </button>
        <p className={styles.msg} role="status" aria-live="polite">
          {state === "sent" && <span className={styles.ok}>{contact.sent}</span>}
          {state === "failed" && <span className={styles.bad}>{contact.failed}</span>}
        </p>
      </div>
    </form>
  );
}
