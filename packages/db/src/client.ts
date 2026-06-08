import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import * as relations from "./relations";

const fullSchema = { ...schema, ...relations };
export type Schema = typeof fullSchema;
export type Database = PostgresJsDatabase<Schema>;

/**
 * Create a Drizzle client over a postgres-js connection.
 *
 * The app connects through the Supabase pooler (PgBouncer, transaction mode)
 * with the service role, which bypasses RLS — so tenant isolation MUST be
 * enforced in the repository layer (see BaseTenantRepository in the API).
 *
 * `prepare: false` is required for PgBouncer transaction-mode pooling.
 */
export function createDb(connectionString: string): {
  db: Database;
  client: postgres.Sql;
} {
  const client = postgres(connectionString, {
    prepare: false,
    max: 10,
  });
  const db = drizzle(client, { schema: fullSchema });
  return { db, client };
}
