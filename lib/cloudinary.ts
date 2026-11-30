import "server-only";
import { createHash } from "node:crypto";
import type { Asset } from "./types";

/**
 * Cloudinary credentials from the environment.
 *   CLOUDINARY_CLOUDNAME     cloud name
 *   CLOUDINARY_KEY_NAME      API key   (the numeric one)
 *   CLOUDINARY_KEY           API secret
 *   CLOUDINARY_FOLDER_NAME   base folder for uploads (optional)
 * CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET override the two above when set.
 * If KEY_NAME isn't numeric it's taken as the key's label, CLOUDINARY_KEY as the API key,
 * and the secret must then be given as CLOUDINARY_API_SECRET.
 */
export function cloudinaryConfig() {
  const env = (k: string) => process.env[k]?.trim().replace(/^["']|["']$/g, "") || "";
  let cloudName = env("CLOUDINARY_CLOUDNAME") || env("CLOUDINARY_CLOUD_NAME");
  let apiKey = env("CLOUDINARY_API_KEY");
  let apiSecret = env("CLOUDINARY_API_SECRET") || env("CLOUDINARY_SECRET") || env("CLOUDINARY_KEY_SECRET");

  // CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name> (the format Cloudinary's dashboard copies)
  const m = env("CLOUDINARY_URL").match(/^cloudinary:\/\/(\d+):([^@]+)@(.+)$/);
  if (m) {
    apiKey ||= m[1];
    apiSecret ||= m[2];
    cloudName ||= m[3];
  }

  // CLOUDINARY_KEY_NAME / CLOUDINARY_KEY: whichever is numeric is the API key; the other one is
  // the secret only if it looks like one (a secret is ~27 chars, a key "name" is a short label)
  const a = env("CLOUDINARY_KEY_NAME");
  const b = env("CLOUDINARY_KEY");
  const looksSecret = (s: string) => s.length >= 20 && !/^\d+$/.test(s);
  if (/^\d+$/.test(a)) {
    apiKey ||= a;
    if (looksSecret(b)) apiSecret ||= b;
  } else if (/^\d+$/.test(b)) {
    apiKey ||= b;
    if (looksSecret(a)) apiSecret ||= a;
  }

  const folder = (env("CLOUDINARY_FOLDER_NAME") || "portfolio").replace(/^\/+|\/+$/g, "");
  const missing = [!cloudName && "cloud name", !apiKey && "API key", !apiSecret && "API secret"].filter(Boolean);
  const problem = missing.length
    ? `Cloudinary ${missing.join(", ")} missing. Add ${
        !apiSecret && cloudName && apiKey
          ? "CLOUDINARY_API_SECRET=<API secret from Cloudinary → Settings → API Keys>"
          : "CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>"
      } to .env and restart the server.`
    : null;
  return { cloudName, apiKey, apiSecret, folder, ok: !problem, problem };
}

/**
 * Checks the credentials against Cloudinary (Admin API ping), so a wrong secret shows up on the
 * dashboard instead of as a failed upload. Result is cached per server process for 5 minutes.
 */
let lastCheck: { at: number; key: string; result: { ok: boolean; message: string } } | null = null;
export async function verifyCloudinary(): Promise<{ ok: boolean; message: string }> {
  const cfg = cloudinaryConfig();
  if (!cfg.ok) return { ok: false, message: cfg.problem! };
  const key = `${cfg.cloudName}:${cfg.apiKey}:${createHash("sha1").update(cfg.apiSecret).digest("hex")}`;
  if (lastCheck && lastCheck.key === key && Date.now() - lastCheck.at < 5 * 60_000) return lastCheck.result;
  let result: { ok: boolean; message: string };
  try {
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/ping`, {
      headers: { Authorization: "Basic " + Buffer.from(`${cfg.apiKey}:${cfg.apiSecret}`).toString("base64") },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) result = { ok: true, message: `Connected (cloud “${cfg.cloudName}”, folder “${cfg.folder}”)` };
    else {
      const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      const msg = body.error?.message ?? `HTTP ${res.status}`;
      result = {
        ok: false,
        message: /api_secret|signature|credentials|401/i.test(msg + res.status)
          ? "Cloudinary rejected the API secret. Copy it again from Cloudinary → Settings → API Keys into CLOUDINARY_API_SECRET."
          : /api_key/i.test(msg)
            ? "Cloudinary doesn't recognise the API key."
            : /cloud_name|not found/i.test(msg)
              ? `Cloud name “${cfg.cloudName}” not found.`
              : `Cloudinary error: ${msg}`,
      };
    }
  } catch (err) {
    return { ok: false, message: `Couldn't reach Cloudinary: ${err instanceof Error ? err.message : err}` };
  }
  lastCheck = { at: Date.now(), key, result };
  return result;
}

export function sign(params: Record<string, string | number>, secret: string) {
  const base = Object.keys(params)
    .filter((k) => params[k] !== "" && params[k] != null)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(base + secret).digest("hex");
}

/** Remove uploaded files. Errors are logged, never thrown (a missing file is not a failure). */
export async function destroyAssets(assets: (Asset | null | undefined)[]) {
  const cfg = cloudinaryConfig();
  if (!cfg.ok) return;
  await Promise.all(
    assets
      .filter((a): a is Asset => !!a?.publicId && a.url.includes("res.cloudinary.com"))
      .map(async (a) => {
        const timestamp = Math.floor(Date.now() / 1000);
        const signature = sign({ public_id: a.publicId, timestamp, invalidate: "true" }, cfg.apiSecret);
        const body = new URLSearchParams({
          public_id: a.publicId,
          timestamp: String(timestamp),
          invalidate: "true",
          api_key: cfg.apiKey,
          signature,
        });
        try {
          const res = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/${a.resourceType || "image"}/destroy`, {
            method: "POST",
            body,
          });
          if (!res.ok) console.warn("[cloudinary] destroy failed", a.publicId, res.status);
        } catch (err) {
          console.warn("[cloudinary] destroy failed", a.publicId, err);
        }
      }),
  );
}

/** Assets present in `before` but gone from `after` (matched by publicId). */
export function removedAssets(before: (Asset | null | undefined)[], after: (Asset | null | undefined)[]) {
  const keep = new Set(after.filter(Boolean).map((a) => a!.publicId));
  return before.filter((a): a is Asset => !!a?.publicId && !keep.has(a.publicId));
}
