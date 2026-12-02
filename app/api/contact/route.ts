import { NextResponse } from "next/server";
import { site } from "@/content/site";
import { dbConfigured } from "@/lib/db";
import { mailConfigured, sendEnquiryMail } from "@/lib/mailer";
import { getProfile, insertEnquiry, recentEnquiriesFrom } from "@/lib/repo";

/**
 * Enquiry form endpoint, used by this site's contact form and by the main portfolio
 * (a separate site, so the endpoint allows cross-origin requests).
 *
 * Every enquiry is:
 *   1. stored in the `enquiries` table (Neon), listed at /admin/enquiries
 *   2. emailed over SMTP with Nodemailer when SMTP_HOST, SMTP_USER and SMTP_PASS are set (lib/mailer.ts)
 *   3. optionally posted as JSON to CONTACT_WEBHOOK_URL (Slack, Discord, Apps Script...)
 *
 * Body (JSON or form data): { name, email, phone?, type?, message, company? (honeypot) }
 * CONTACT_ALLOWED_ORIGINS: optional comma-separated list of sites allowed to post (default: any).
 */

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  const allowed = (process.env.CONTACT_ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  const allow = !allowed.length ? "*" : allowed.includes(origin) ? origin : allowed[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept",
    "Access-Control-Max-Age": "86400",
    ...(allow !== "*" ? { Vary: "Origin" } : {}),
  };
}

export async function OPTIONS(req: Request) {
  return new NextResponse(null, { status: 204, headers: cors(req) });
}

export async function POST(req: Request) {
  const headers = cors(req);
  const reply = (body: Record<string, unknown>, status = 200) => NextResponse.json(body, { status, headers });

  let body: Record<string, unknown>;
  try {
    const type = req.headers.get("content-type") ?? "";
    body = type.includes("application/json")
      ? await req.json()
      : Object.fromEntries((await req.formData()).entries());
  } catch {
    return reply({ error: "Invalid request" }, 400);
  }

  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const name = str(body.name, 120);
  const email = str(body.email, 200);
  const phone = str(body.phone, 40);
  const type = str(body.type ?? body.topic, 60);
  const message = str(body.message, 5000);

  // honeypot: bots fill hidden fields; pretend success so they move on
  if (str(body.company, 200)) return reply({ ok: true });

  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return reply({ error: "Name, a valid email and a message are required." }, 422);
  }

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || null;
  const userAgent = req.headers.get("user-agent")?.slice(0, 400) ?? null;
  const webhook = process.env.CONTACT_WEBHOOK_URL;

  if (!dbConfigured() && !webhook && !mailConfigured()) {
    console.warn("[contact] none of DATABASE_URI, SMTP_* or CONTACT_WEBHOOK_URL is set; enquiry not delivered.");
    return reply({ error: "Contact form is not configured." }, 503);
  }

  let storedId: string | null = null;
  if (dbConfigured()) {
    try {
      if (ip && (await recentEnquiriesFrom(ip, 10)) >= 5) {
        return reply({ error: "Too many messages. Please try again later." }, 429);
      }
      storedId = await insertEnquiry({ name, email, phone, topic: type, message, ip, userAgent });
    } catch (err) {
      console.error("[contact] could not store enquiry:", err);
    }
  }

  const self = new URL(req.url).origin;
  const source = req.headers.get("origin") || req.headers.get("referer") || self;

  const [mailed, forwarded] = await Promise.all([
    (async () => {
      if (!mailConfigured()) return false;
      let fallbackTo = site.email;
      if (dbConfigured()) fallbackTo = (await getProfile().catch(() => null))?.email || fallbackTo;
      return sendEnquiryMail(
        { name, email, phone, topic: type, message, source, adminUrl: storedId ? `${self}/admin/enquiries/${storedId}` : null },
        fallbackTo,
      );
    })(),
    (async () => {
      if (!webhook) return false;
      try {
        const res = await fetch(webhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, phone, type, message, source, sentAt: new Date().toISOString() }),
        });
        if (!res.ok) console.error("[contact] webhook", res.status);
        return res.ok;
      } catch (err) {
        console.error("[contact] webhook failed:", err);
        return false;
      }
    })(),
  ]);

  if (!storedId && !mailed && !forwarded) return reply({ error: "Delivery failed." }, 502);
  return reply({ ok: true, stored: !!storedId, emailed: mailed });
}
