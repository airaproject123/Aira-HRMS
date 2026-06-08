import { defineConfig } from "drizzle-kit";
import { config as loadEnv } from "dotenv";
import { resolve } from "node:path";

// Load the monorepo-root .env (drizzle-kit does not auto-load it).
// drizzle-kit runs with cwd = packages/db, so the root .env is two levels up.
loadEnv({ path: resolve(process.cwd(), "../../.env") });

// drizzle-kit needs a direct (non-pooled) connection for migrations.
const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!url) {
  throw new Error("DIRECT_URL (or DATABASE_URL) must be set for drizzle-kit");
}

export default defineConfig({
  schema: "./src/schema/index.ts",
  out: "./migrations",
  dialect: "postgresql",
  dbCredentials: { url },
  verbose: true,
  strict: true,
});
