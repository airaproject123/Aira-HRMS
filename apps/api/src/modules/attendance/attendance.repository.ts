import { Inject, Injectable } from "@nestjs/common";
import { and, desc, eq } from "drizzle-orm";
import { attendanceLogs } from "@airaos/db";
import { DB, type Db } from "../../infra/database/database.module";
import { BaseTenantRepository } from "../../common/repository/base-tenant.repository";

@Injectable()
export class AttendanceRepository extends BaseTenantRepository<typeof attendanceLogs> {
  constructor(@Inject(DB) db: Db) {
    super(db, attendanceLogs);
  }

  async todayForEmployee(tenantId: string, employeeId: string, workDate: string) {
    const [row] = await this.db.select().from(attendanceLogs).where(and(
      eq(attendanceLogs.tenantId, tenantId),
      eq(attendanceLogs.employeeId, employeeId),
      eq(attendanceLogs.workDate, workDate),
    )).limit(1);
    return row;
  }

  todayForTenant(tenantId: string, workDate: string) {
    return this.db.select().from(attendanceLogs).where(and(
      eq(attendanceLogs.tenantId, tenantId),
      eq(attendanceLogs.workDate, workDate),
    )).orderBy(desc(attendanceLogs.checkIn)).limit(500);
  }

  async upsertCheckIn(values: typeof attendanceLogs.$inferInsert) {
    const [row] = await this.db.insert(attendanceLogs).values(values).returning();
    return row;
  }

  async patch(tenantId: string, id: string, values: Partial<typeof attendanceLogs.$inferInsert>) {
    const [row] = await this.db.update(attendanceLogs).set(values)
      .where(and(eq(attendanceLogs.tenantId, tenantId), eq(attendanceLogs.id, id))).returning();
    return row;
  }
}
