import { and, eq, isNull, SQL } from "drizzle-orm";
import type { PgTableWithColumns } from "drizzle-orm/pg-core";
import type { Db } from "../../infra/database/database.module";

/**
 * Every tenant-scoped read/write goes through here. The tenantId predicate is
 * appended unconditionally — there is no API to query without it. This is the
 * PRIMARY tenant-isolation layer (RLS is the backstop; Drizzle uses the service
 * role through PgBouncer and bypasses RLS, so this predicate is non-negotiable).
 *
 * tenantId always arrives from the verified JWT (TenantGuard / @Tenant) —
 * NEVER from request body or query params.
 */
export abstract class BaseTenantRepository<T extends PgTableWithColumns<any>> {
  protected constructor(
    protected readonly db: Db,
    protected readonly table: T,
  ) {}

  protected scoped(tenantId: string, extra?: SQL): SQL | undefined {
    const t = this.table as any;
    const base = eq(t.tenantId, tenantId);
    const notDeleted = t.deletedAt ? isNull(t.deletedAt) : undefined;
    return and(base, notDeleted, extra);
  }

  async findById(tenantId: string, id: string): Promise<T["$inferSelect"] | undefined> {
    const t = this.table as any;
    const rows = await this.db
      .select()
      .from(this.table as any)
      .where(this.scoped(tenantId, eq(t.id, id)))
      .limit(1);
    return rows[0];
  }

  async list(tenantId: string, opts: { limit?: number; extra?: SQL } = {}): Promise<T["$inferSelect"][]> {
    return this.db
      .select()
      .from(this.table as any)
      .where(this.scoped(tenantId, opts.extra))
      .limit(opts.limit ?? 50) as any;
  }

  async insert(tenantId: string, values: Record<string, unknown>): Promise<T["$inferSelect"]> {
    const [row] = await this.db
      .insert(this.table as any)
      .values({ ...values, tenantId })
      .returning();
    return row as any;
  }

  async update(tenantId: string, id: string, values: Record<string, unknown>): Promise<T["$inferSelect"] | undefined> {
    const t = this.table as any;
    const [row] = await this.db
      .update(this.table as any)
      .set({ ...values, ...(t.updatedAt ? { updatedAt: new Date() } : {}) })
      .where(this.scoped(tenantId, eq(t.id, id)))
      .returning();
    return row as any;
  }

  /** Soft delete when the table has deletedAt; otherwise a hard delete. */
  async softDelete(tenantId: string, id: string): Promise<void> {
    const t = this.table as any;
    if (t.deletedAt) {
      await this.db
        .update(this.table as any)
        .set({ deletedAt: new Date() })
        .where(this.scoped(tenantId, eq(t.id, id)));
    } else {
      await this.db.delete(this.table as any).where(and(eq(t.tenantId, tenantId), eq(t.id, id)));
    }
  }
}
