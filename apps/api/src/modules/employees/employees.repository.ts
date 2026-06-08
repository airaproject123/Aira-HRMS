import { Inject, Injectable } from "@nestjs/common";
import { and, asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { employees, departments, designations } from "@airaos/db";
import { DB, type Db } from "../../infra/database/database.module";
import { BaseTenantRepository } from "../../common/repository/base-tenant.repository";

type EmpStatus = (typeof employees.status.enumValues)[number];

interface SearchOpts {
  q?: string;
  status?: EmpStatus;
  limit: number;
  offset: number;
  sort?: string;
}

const SORTABLE = {
  createdAt: employees.createdAt,
  fullName: employees.fullName,
  employeeCode: employees.employeeCode,
  status: employees.status,
  dateOfJoining: employees.dateOfJoining,
} as const;

@Injectable()
export class EmployeesRepository extends BaseTenantRepository<typeof employees> {
  constructor(@Inject(DB) db: Db) {
    super(db, employees);
  }

  private buildFilter(opts: { q?: string; status?: EmpStatus }): SQL | undefined {
    const parts: (SQL | undefined)[] = [];
    if (opts.q) {
      parts.push(or(ilike(employees.fullName, `%${opts.q}%`), ilike(employees.employeeCode, `%${opts.q}%`), ilike(employees.email, `%${opts.q}%`)));
    }
    if (opts.status) parts.push(eq(employees.status, opts.status));
    return parts.length ? and(...parts) : undefined;
  }

  private orderBy(sort?: string) {
    const descending = sort?.startsWith("-");
    const key = (sort?.replace(/^-/, "") ?? "createdAt") as keyof typeof SORTABLE;
    const col = SORTABLE[key] ?? employees.createdAt;
    return descending ? desc(col) : sort ? asc(col) : desc(employees.createdAt);
  }

  async search(tenantId: string, opts: SearchOpts) {
    return this.db
      .select()
      .from(employees)
      .where(this.scoped(tenantId, this.buildFilter(opts)))
      .orderBy(this.orderBy(opts.sort))
      .limit(opts.limit)
      .offset(opts.offset);
  }

  async count(tenantId: string, opts: { q?: string; status?: EmpStatus }): Promise<number> {
    const [row] = await this.db
      .select({ n: sql<number>`count(*)::int` })
      .from(employees)
      .where(this.scoped(tenantId, this.buildFilter(opts)));
    return row?.n ?? 0;
  }

  async findByCode(tenantId: string, code: string) {
    const [row] = await this.db.select().from(employees)
      .where(this.scoped(tenantId, eq(employees.employeeCode, code))).limit(1);
    return row;
  }

  async findByUserId(tenantId: string, userId: string) {
    const [row] = await this.db.select().from(employees)
      .where(this.scoped(tenantId, eq(employees.userId, userId))).limit(1);
    return row;
  }
}

@Injectable()
export class DepartmentsRepository extends BaseTenantRepository<typeof departments> {
  constructor(@Inject(DB) db: Db) {
    super(db, departments);
  }
  async all(tenantId: string) {
    return this.db.select().from(departments).where(eq(departments.tenantId, tenantId));
  }
}

@Injectable()
export class DesignationsRepository extends BaseTenantRepository<typeof designations> {
  constructor(@Inject(DB) db: Db) {
    super(db, designations);
  }
  async all(tenantId: string) {
    return this.db.select().from(designations).where(and(eq(designations.tenantId, tenantId)));
  }
}
