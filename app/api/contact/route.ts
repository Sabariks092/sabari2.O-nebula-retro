import { NextResponse } from "next/server";
import { dbConfigured } from "@/lib/db";
import { insertEnquiry, recentEnquiriesFrom } from "@/lib/repo";

/**
 * Enquiry form endpoint. Messages are stored in the `enquiries` table (Neon) and listed
 * in the admin panel at /admin/enquiries.
 * Optional: CONTACT_WEBHOOK_URL also receives each message as JSON (Slack, Discord, Apps Script...).
 */
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const name = str(body.name, 120);
  const email = str(body.email, 200);
  const phone = str(body.phone, 40);
  const type = str(body.type, 60);
  const message = str(body.message, 5000);

  // honeypot: bots fill hidden fields; pretend success so they move on
  if (str(body.company, 200)) return NextResponse.json({ ok: true });

  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Name, a valid email and a message are required." }, { status: 422 });
  }

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || null;
  const userAgent = req.headers.get("user-agent")?.slice(0, 400) ?? null;
  const webhook = process.env.CONTACT_WEBHOOK_URL;

  if (!dbConfigured() && !webhook) {
    console.warn("[contact] neither DATABASE_URI nor CONTACT_WEBHOOK_URL is set; enquiry not delivered.");
    return NextResponse.json({ error: "Contact form is not configured." }, { status: 503 });
  }

  let stored = false;
  if (dbConfigured()) {
    try {
      if (ip && (await recentEnquiriesFrom(ip, 10)) >= 5) {
        return NextResponse.json({ error: "Too many messages. Please try again later." }, { status: 429 });
      }
      await insertEnquiry({ name, email, phone, topic: type, message, ip, userAgent });
      stored = true;
    } catch (err) {
      console.error("[contact] could not store enquiry:", err);
    }
  }

  let forwarded = false;
  if (webhook) {
    try {
      const res = await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, type, message, sentAt: new Date().toISOString() }),
      });
      forwarded = res.ok;
      if (!res.ok) console.error("[contact] webhook", res.status);
    } catch (err) {
      console.error("[contact] webhook failed:", err);
    }
  }

  if (!stored && !forwarded) return NextResponse.json({ error: "Delivery failed." }, { status: 502 });
  return NextResponse.json({ ok: true });
}
