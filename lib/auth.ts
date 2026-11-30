import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SESSION_TTL_S, sessionSecret, signSession, verifySession } from "./session";

/**
 * Single super-admin account, defined in the environment:
 *   ADMIN_EMAIL     login email
 *   ADMIN_PASSWORD  login password (or ADMIN_PASSWORD_SHA256: hex sha256 of it)
 *   ADMIN_SESSION_SECRET  signs the session cookie (32+ chars; JWT_SECRET is used if it's that long)
 */
export function authConfigured() {
  return Boolean(
    process.env.ADMIN_EMAIL &&
      (process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD_SHA256) &&
      sessionSecret(),
  );
}

const sha = (s: string) => createHash("sha256").update(s, "utf8").digest();

export function checkCredentials(email: string, password: string) {
  const wantEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const wantHash = process.env.ADMIN_PASSWORD_SHA256
    ? Buffer.from(process.env.ADMIN_PASSWORD_SHA256.trim(), "hex")
    : sha(process.env.ADMIN_PASSWORD ?? "");
  const emailOk = timingSafeEqual(sha(email.trim().toLowerCase()), sha(wantEmail));
  const got = sha(password);
  const passOk = wantHash.length === got.length && timingSafeEqual(got, wantHash);
  return Boolean(wantEmail) && emailOk && passOk;
}

export async function startSession(email: string) {
  const token = await signSession(email.trim().toLowerCase());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_S,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function getSession() {
  return verifySession((await cookies()).get(SESSION_COOKIE)?.value);
}

/** For pages and layouts: bounce to the login page when signed out. */
export async function requireAdminPage() {
  const s = await getSession();
  if (!s) redirect("/admin/login");
  return s;
}

/** For server actions and route handlers: throws when signed out. */
export async function requireAdmin() {
  const s = await getSession();
  if (!s) throw new AuthError();
  return s;
}

export class AuthError extends Error {
  constructor() {
    super("Your session has expired. Sign in again.");
  }
}

/* naive in-memory login throttle (per server instance) */
const attempts = new Map<string, { n: number; until: number }>();
export function loginThrottle(key: string) {
  const now = Date.now();
  const a = attempts.get(key);
  if (a && a.until > now && a.n >= 5) return Math.ceil((a.until - now) / 60000);
  return 0;
}
export function loginFailed(key: string) {
  const now = Date.now();
  const a = attempts.get(key);
  if (!a || a.until < now) attempts.set(key, { n: 1, until: now + 15 * 60_000 });
  else a.n++;
}
export function loginSucceeded(key: string) {
  attempts.delete(key);
}
