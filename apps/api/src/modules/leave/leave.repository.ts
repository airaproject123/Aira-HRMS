import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, desc, eq, sql } from "drizzle-orm";
import { leaveRequests, leaveBalances, leaveTypes, employees } from "@airaos/db";
import { DB, type Db } from "../../infra/database/database.module";
import { BaseTenantRepository } from "../../common/repository/base-tenant.repository";

@Injectable()
export class LeaveRepository extends BaseTenantRepository<typeof leaveRequests> {
  constructor(@Inject(DB) db: Db) {
    super(db, leaveRequests);
  }

  /** A request's own row + the leave-type name (for the employee's own view). */
  listForEmployee(tenantId: string, employeeId: string) {
    return this.db
      .select({
        id: leaveRequests.id,
        employeeId: leaveRequests.employeeId,
        leaveTypeId: leaveRequests.leaveTypeId,
        leaveTypeName: leaveTypes.name,
        fromDate: leaveRequests.fromDate,
        toDate: leaveRequests.toDate,
        days: leaveRequests.days,
        reason: leaveRequests.reason,
        status: leaveRequests.status,
        createdAt: leaveRequests.createdAt,
      })
      .from(leaveRequests)
      .innerJoin(leaveTypes, eq(leaveTypes.id, leaveRequests.leaveTypeId))
      .where(and(eq(leaveRequests.tenantId, tenantId), eq(leaveRequests.employeeId, employeeId)))
      .orderBy(desc(leaveRequests.createdAt))
      .limit(100);
  }

  /** Pending requests enriched with employee + type — the approvals inbox. */
  listPending(tenantId: string) {
    return this.db
      .select({
        id: leaveRequests.id,
        employeeId: leaveRequests.employeeId,
        employeeName: employees.fullName,
        employeeCode: employees.employeeCode,
        leaveTypeId: leaveRequests.leaveTypeId,
        leaveTypeName: leaveTypes.name,
        fromDate: leaveRequests.fromDate,
        toDate: leaveRequests.toDate,
        days: leaveRequests.days,
        reason: leaveRequests.reason,
        status: leaveRequests.status,
        createdAt: leaveRequests.createdAt,
      })
      .from(leaveRequests)
      .innerJoin(leaveTypes, eq(leaveTypes.id, leaveRequests.leaveTypeId))
      .innerJoin(employees, eq(employees.id, leaveRequests.employeeId))
      .where(and(eq(leaveRequests.tenantId, tenantId), eq(leaveRequests.status, "pending")))
      .orderBy(desc(leaveRequests.createdAt))
      .limit(100);
  }

  async insertRequest(tenantId: string, values: typeof leaveRequests.$inferInsert, tx?: Db) {
    const conn = tx ?? this.db;
    const [row] = await conn.insert(leaveRequests).values({ ...values, tenantId }).returning();
    return row;
  }
}

@Injectable()
export class LeaveTypesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  list(tenantId: string) {
    return this.db.select().from(leaveTypes).where(eq(leaveTypes.tenantId, tenantId)).orderBy(leaveTypes.name);
  }

  async create(tenantId: string, values: Omit<typeof leaveTypes.$inferInsert, "tenantId">) {
    const [row] = await this.db.insert(leaveTypes).values({ ...values, tenantId }).returning();
    return row;
  }
}

@Injectable()
export class LeaveBalanceRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  private year() {
    return new Date().getUTCFullYear();
  }

  async getCurrent(tenantId: string, employeeId: string, leaveTypeId: string, tx?: Db) {
    const conn = tx ?? this.db;
    const year = this.year();
    const [bal] = await conn.select().from(leaveBalances).where(and(
      eq(leaveBalances.tenantId, tenantId),
      eq(leaveBalances.employeeId, employeeId),
      eq(leaveBalances.leaveTypeId, leaveTypeId),
      eq(leaveBalances.year, year),
    )).limit(1);
    if (bal) return bal;

    const [type] = await conn.select().from(leaveTypes).where(and(
      eq(leaveTypes.tenantId, tenantId), eq(leaveTypes.id, leaveTypeId),
    )).limit(1);
    if (!type) throw new NotFoundException("Leave type not found");

    const [created] = await conn.insert(leaveBalances).values({
      tenantId, employeeId, leaveTypeId, year, allocated: type.annualQuota, used: "0",
    }).returning();
    return created;
  }

  /** All balances for the employee this year, initialising any missing types. */
  async listForEmployee(tenantId: string, employeeId: string) {
    const types = await this.db.select().from(leaveTypes).where(eq(leaveTypes.tenantId, tenantId)).orderBy(leaveTypes.name);
    const out = [];
    for (const type of types) {
      const bal = await this.getCurrent(tenantId, employeeId, type.id);
      const allocated = Number(bal.allocated);
      const used = Number(bal.used);
      out.push({
        leaveTypeId: type.id,
        name: type.name,
        code: type.code,
        year: this.year(),
        allocated,
        used,
        available: allocated - used,
      });
    }
    return out;
  }

  async addUsed(tenantId: string, balanceId: string, days: number, tx?: Db) {
    const conn = tx ?? this.db;
    await conn.update(leaveBalances)
      .set({ used: sql`${leaveBalances.used} + ${days}` })
      .where(and(eq(leaveBalances.tenantId, tenantId), eq(leaveBalances.id, balanceId)));
  }
}
