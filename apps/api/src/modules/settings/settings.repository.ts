import { Inject, Injectable } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { tenants, branches } from "@airaos/db";
import { DB, type Db } from "../../infra/database/database.module";

@Injectable()
export class SettingsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async getTenant(id: string) {
    const [row] = await this.db.select().from(tenants).where(eq(tenants.id, id)).limit(1);
    return row;
  }

  async updateTenant(id: string, values: Partial<typeof tenants.$inferInsert>) {
    const [row] = await this.db.update(tenants).set({ ...values, updatedAt: new Date() })
      .where(eq(tenants.id, id)).returning();
    return row;
  }

  async listBranches(tenantId: string) {
    return this.db.select().from(branches).where(eq(branches.tenantId, tenantId));
  }

  async createBranch(values: typeof branches.$inferInsert) {
    const [row] = await this.db.insert(branches).values(values).returning();
    return row;
  }
}
