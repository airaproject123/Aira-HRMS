import { Inject, Injectable } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { kpis, okrObjectives, appraisalCycles, appraisals, feedback360, employees } from "@airaos/db";
import { DB, type Db } from "../../infra/database/database.module";

@Injectable()
export class PerformanceRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  // ── KPIs ─────────────────────────────────────────────────────────────────

  async listKpis(tenantId: string) {
    return this.db.select().from(kpis).where(eq(kpis.tenantId, tenantId));
  }

  // ── OKRs ─────────────────────────────────────────────────────────────────

  async listOkrs(tenantId: string) {
    return this.db.select({
      id: okrObjectives.id,
      title: okrObjectives.title,
      period: okrObjectives.period,
      keyResults: okrObjectives.keyResults,
      employeeId: okrObjectives.employeeId,
      employeeName: employees.fullName,
    })
      .from(okrObjectives)
      .leftJoin(employees, eq(okrObjectives.employeeId, employees.id))
      .where(eq(okrObjectives.tenantId, tenantId));
  }

  async getOkr(tenantId: string, id: string) {
    const [row] = await this.db.select().from(okrObjectives).where(and(eq(okrObjectives.tenantId, tenantId), eq(okrObjectives.id, id))).limit(1);
    return row;
  }

  async createOkr(values: typeof okrObjectives.$inferInsert) {
    const [row] = await this.db.insert(okrObjectives).values(values).returning();
    return row;
  }

  async updateOkr(tenantId: string, id: string, values: Partial<typeof okrObjectives.$inferInsert>) {
    const [row] = await this.db.update(okrObjectives).set(values)
      .where(and(eq(okrObjectives.tenantId, tenantId), eq(okrObjectives.id, id))).returning();
    return row;
  }

  // ── Appraisals ───────────────────────────────────────────────────────────

  async listAppraisalCycles(tenantId: string) {
    return this.db.select().from(appraisalCycles).where(eq(appraisalCycles.tenantId, tenantId));
  }

  async createAppraisalCycle(values: typeof appraisalCycles.$inferInsert) {
    const [row] = await this.db.insert(appraisalCycles).values(values).returning();
    return row;
  }

  async listAppraisalsByCycle(tenantId: string, cycleId: string) {
    return this.db.select({
      id: appraisals.id,
      cycleId: appraisals.cycleId,
      employeeId: appraisals.employeeId,
      employeeName: employees.fullName,
      rating: appraisals.rating,
      summary: appraisals.summary,
    })
      .from(appraisals)
      .innerJoin(employees, eq(appraisals.employeeId, employees.id))
      .where(and(eq(appraisals.tenantId, tenantId), eq(appraisals.cycleId, cycleId)));
  }

  async createAppraisal(values: typeof appraisals.$inferInsert) {
    const [row] = await this.db.insert(appraisals).values(values).returning();
    return row;
  }

  async updateAppraisal(tenantId: string, id: string, values: Partial<typeof appraisals.$inferInsert>) {
    const [row] = await this.db.update(appraisals).set(values)
      .where(and(eq(appraisals.tenantId, tenantId), eq(appraisals.id, id))).returning();
    return row;
  }

  // ── 360 Feedback ─────────────────────────────────────────────────────────

  async getFeedbackForAppraisal(tenantId: string, appraisalId: string) {
    return this.db.select({
      id: feedback360.id,
      reviewerId: feedback360.reviewerId,
      reviewerName: employees.fullName,
      responses: feedback360.responses,
      createdAt: feedback360.createdAt,
    })
      .from(feedback360)
      .leftJoin(employees, eq(feedback360.reviewerId, employees.id))
      .where(and(eq(feedback360.tenantId, tenantId), eq(feedback360.appraisalId, appraisalId)));
  }

  async createFeedback(values: typeof feedback360.$inferInsert) {
    const [row] = await this.db.insert(feedback360).values(values).returning();
    return row;
  }
}
