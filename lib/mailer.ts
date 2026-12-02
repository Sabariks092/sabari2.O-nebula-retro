import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

/**
 * Enquiry alert email, sent over SMTP with Nodemailer.
 *   SMTP_HOST          e.g. smtp.gmail.com                                  (required)
 *   SMTP_PORT          465 (SSL) or 587 (STARTTLS)                          (default 465)
 *   SMTP_USER          SMTP login                                           (required)
 *   SMTP_PASS          SMTP password; for Gmail an App Password              (required)
 *   SMTP_FROM          sender address or "Name <address>"                   (default: SMTP_USER)
 *   CONTACT_EMAIL_TO   where alerts go; comma-separated for several         (default: profile email, then SMTP_USER)
 */
const env = (k: string) => process.env[k]?.trim().replace(/^["']|["']$/g, "") || "";

export function mailConfigured() {
  return Boolean(env("SMTP_HOST") && env("SMTP_USER") && env("SMTP_PASS"));
}

let transport: Transporter | null = null;
function transporter() {
  if (!transport) {
    const port = Number(env("SMTP_PORT") || 465);
    transport = nodemailer.createTransport({
      host: env("SMTP_HOST"),
      port,
      secure: port === 465, // 465 = SSL from the start; 587/25 upgrade with STARTTLS
      auth: { user: env("SMTP_USER"), pass: env("SMTP_PASS") },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
  }
  return transport;
}

export type EnquiryMail = {
  name: string;
  email: string;
  phone: string;
  topic: string;
  message: string;
  source: string;
  adminUrl?: string | null;
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function sendEnquiryMail(e: EnquiryMail, fallbackTo: string): Promise<boolean> {
  if (!mailConfigured()) return false;
  const to = (env("CONTACT_EMAIL_TO") || fallbackTo || env("SMTP_USER"))
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const fromAddr = env("SMTP_FROM") || env("SMTP_USER");
  // a bare address gets a friendly name in the inbox
  const from = fromAddr.includes("<") ? fromAddr : `"Portfolio enquiries" <${fromAddr}>`;

  const rows: [string, string][] = [
    ["Name", e.name],
    ["Email", e.email],
    ["Phone", e.phone || "—"],
    ["About", e.topic || "—"],
    ["Sent from", e.source],
  ];
  const text = `${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${e.message}${e.adminUrl ? `\n\nOpen in admin: ${e.adminUrl}` : ""}`;
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;color:#111">
  <h2 style="margin:0 0 12px;font-size:18px">New enquiry: ${esc(e.topic || "Message")}</h2>
  <table style="border-collapse:collapse">${rows
    .map(([k, v]) => `<tr><td style="padding:3px 14px 3px 0;color:#666">${k}</td><td style="padding:3px 0"><b>${esc(v)}</b></td></tr>`)
    .join("")}</table>
  <p style="white-space:pre-wrap;margin:16px 0;padding:14px;background:#f5f5f5;border-radius:8px">${esc(e.message)}</p>
  <p style="color:#666;font-size:13px">Reply to this email to answer ${esc(e.name)} directly.${
    e.adminUrl ? ` <a href="${esc(e.adminUrl)}">Open in admin</a>` : ""
  }</p>
</div>`;

  try {
    await transporter().sendMail({
      from,
      to,
      replyTo: { name: e.name, address: e.email },
      subject: `[Portfolio] ${e.topic || "Enquiry"} — ${e.name}`,
      text,
      html,
    });
    return true;
  } catch (err) {
    console.error("[mail] SMTP send failed:", err instanceof Error ? err.message : err);
    transport = null; // rebuild the connection next time (e.g. after a credentials fix)
    return false;
  }
}
