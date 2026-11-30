import "server-only";
import { redirect } from "next/navigation";
import { dbConfigured } from "./db";
import * as repo from "./repo";

export async function dbState(): Promise<{ configured: boolean; ready: boolean; error: string | null }> {
  if (!dbConfigured()) return { configured: false, ready: false, error: null };
  try {
    return { configured: true, ready: await repo.schemaReady(), error: null };
  } catch (err) {
    return { configured: true, ready: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/** Admin pages other than the dashboard need the tables; send to the dashboard's setup step otherwise. */
export async function requireDb() {
  const s = await dbState();
  if (!s.ready) redirect("/admin");
}
