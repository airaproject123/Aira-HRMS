import postgres from "postgres";
import { config } from "dotenv";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(here, "../../.env") });

const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!url) throw new Error("DIRECT_URL not set");

const sqlText = readFileSync(resolve(here, "migrations/9999_rls.sql"), "utf8");
const sql = postgres(url, { prepare: false, max: 1, ssl: "require" });

try {
  await sql.unsafe(sqlText);
  console.log("✓ RLS policies + auth trigger applied");
} catch (err) {
  console.error("RLS apply failed:", err.message);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 3 });
}
