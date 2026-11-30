import { jwtVerify, SignJWT } from "jose";

/* Session token helpers. No Node-only APIs, so proxy.ts can use them too. */

export const SESSION_COOKIE = "admin_session";
export const SESSION_TTL_S = 60 * 60 * 24 * 7; // 7 days

/** ADMIN_SESSION_SECRET, or JWT_SECRET when that's long enough. Short secrets can be brute-forced. */
export function sessionSecret() {
  const s = process.env.ADMIN_SESSION_SECRET || process.env.JWT_SECRET || "";
  return s.length >= 32 ? s : null;
}

function key() {
  const secret = sessionSecret();
  if (!secret) throw new Error("Set ADMIN_SESSION_SECRET (32+ random characters) to sign admin sessions");
  return new TextEncoder().encode(secret);
}

export async function signSession(email: string) {
  return new SignJWT({ role: "superadmin" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(email)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_S}s`)
    .setAudience("portfolio-admin")
    .sign(key());
}

export async function verifySession(token: string | undefined | null): Promise<{ email: string } | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { audience: "portfolio-admin", algorithms: ["HS256"] });
    if (payload.role !== "superadmin" || !payload.sub) return null;
    // tokens die when the admin email changes
    if (process.env.ADMIN_EMAIL && payload.sub.toLowerCase() !== process.env.ADMIN_EMAIL.trim().toLowerCase()) return null;
    return { email: payload.sub };
  } catch {
    return null;
  }
}
