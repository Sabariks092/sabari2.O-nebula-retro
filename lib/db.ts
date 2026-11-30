import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let client: NeonQueryFunction<false, false> | null = null;

export function dbConfigured() {
  return Boolean(process.env.DATABASE_URI || process.env.DATABASE_URL);
}

/** Neon HTTP client (one per server instance). Reads DATABASE_URI from the environment. */
export function db() {
  if (!client) {
    const url = process.env.DATABASE_URI || process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URI is not set");
    client = neon(url);
  }
  return client;
}

/** Parameterised query with $1..$n placeholders. */
export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  return (await db().query(text, params)) as T[];
}

/** JSON value for a ::jsonb parameter. */
export const json = (v: unknown) => JSON.stringify(v ?? null);
