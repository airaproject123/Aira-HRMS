import { Global, Module, type OnModuleDestroy, Inject } from "@nestjs/common";
import { createDb, type Database } from "@airaos/db";
import type postgres from "postgres";
import { ENV } from "../../config/config.module";
import type { Env } from "../../config/env";

export const DB = Symbol("DB");
export const PG_CLIENT = Symbol("PG_CLIENT");

/** Injectable Drizzle database type alias used across repositories. */
export type Db = Database;

@Global()
@Module({
  providers: [
    {
      provide: PG_CLIENT,
      inject: [ENV],
      useFactory: (env: Env) => createDb(env.DATABASE_URL),
    },
    {
      provide: DB,
      inject: [PG_CLIENT],
      useFactory: (c: { db: Database }) => c.db,
    },
  ],
  exports: [DB, PG_CLIENT],
})
export class DatabaseModule implements OnModuleDestroy {
  constructor(@Inject(PG_CLIENT) private readonly conn: { client: postgres.Sql }) {}
  async onModuleDestroy() {
    await this.conn.client.end({ timeout: 5 });
  }
}
