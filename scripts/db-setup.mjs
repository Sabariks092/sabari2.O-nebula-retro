// Creates the portfolio tables in Neon. Usage: npm run db:setup
// (Reads DATABASE_URI from .env; the same statements as lib/schema.ts.)
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

try { process.loadEnvFile(".env"); } catch {}
try { process.loadEnvFile(".env.local"); } catch {}
const url = process.env.DATABASE_URI || process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URI is not set");
  process.exit(1);
}

// pull the SQL out of lib/schema.ts so there's one source of truth
const src = readFileSync(new URL("../lib/schema.ts", import.meta.url), "utf8");
const statements = [...src.matchAll(/`([\s\S]*?)`/g)].map((m) => m[1].trim()).filter((s) => /^(CREATE|ALTER|DO)/i.test(s));

const sql = neon(url);
for (const s of statements) {
  await sql.query(s);
  console.log("✓", s.split("\n")[0].slice(0, 70));
}
console.log(`Done: ${statements.length} statements. Open /admin and use "Import content" to copy content/*.ts in.`);
