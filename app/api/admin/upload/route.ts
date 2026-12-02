import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { cloudinaryConfig, sign } from "@/lib/cloudinary";

/**
 * Signs a direct browser -> Cloudinary upload. The file never passes through this server;
 * the browser posts it to Cloudinary with these parameters.
 * Body: { kind: "works" | "experience" | "education" | "skills" | "profile" | "resume" }
 */
const KINDS = ["works", "experience", "education", "skills", "profile", "resume"] as const;

export async function POST(req: Request) {
  if (!(await getSession())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const cfg = cloudinaryConfig();
  if (!cfg.ok) {
    return NextResponse.json({ error: cfg.problem }, { status: 503 });
  }

  const body = (await req.json().catch(() => ({}))) as { kind?: string };
  const kind = (KINDS as readonly string[]).includes(body.kind ?? "") ? body.kind! : "works";
  const folder = `${cfg.folder}/${kind}`;
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { folder, timestamp, use_filename: "true", unique_filename: "true" };

  return NextResponse.json({
    cloudName: cfg.cloudName,
    apiKey: cfg.apiKey,
    // PDFs/docs go up as "raw" so they're always downloadable; everything else as images
    resourceType: kind === "resume" ? "raw" : "image",
    params,
    signature: sign(params, cfg.apiSecret),
  });
}
