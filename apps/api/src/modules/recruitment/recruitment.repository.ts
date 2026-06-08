import { Inject, Injectable } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { jobs, candidates, applications, interviews, departments } from "@airaos/db";
import { DB, type Db } from "../../infra/database/database.module";

@Injectable()
export class RecruitmentRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  // ── Jobs ─────────────────────────────────────────────────────────────────

  async listJobs(tenantId: string) {
    return this.db.select({
      id: jobs.id,
      title: jobs.title,
      departmentId: jobs.departmentId,
      departmentName: departments.name,
      openings: jobs.openings,
      status: jobs.status,
      createdAt: jobs.createdAt,
    })
      .from(jobs)
      .leftJoin(departments, eq(jobs.departmentId, departments.id))
      .where(eq(jobs.tenantId, tenantId));
  }

  async getJob(tenantId: string, id: string) {
    const [row] = await this.db.select().from(jobs).where(and(eq(jobs.tenantId, tenantId), eq(jobs.id, id))).limit(1);
    return row;
  }

  async createJob(values: typeof jobs.$inferInsert) {
    const [row] = await this.db.insert(jobs).values(values).returning();
    return row;
  }

  async updateJob(tenantId: string, id: string, values: Partial<typeof jobs.$inferInsert>) {
    const [row] = await this.db.update(jobs).set(values)
      .where(and(eq(jobs.tenantId, tenantId), eq(jobs.id, id))).returning();
    return row;
  }

  // ── Candidates ───────────────────────────────────────────────────────────

  async listCandidates(tenantId: string) {
    return this.db.select().from(candidates).where(eq(candidates.tenantId, tenantId));
  }

  async createCandidate(values: typeof candidates.$inferInsert) {
    const [row] = await this.db.insert(candidates).values(values).returning();
    return row;
  }

  // ── Applications ─────────────────────────────────────────────────────────

  async listApplicationsForJob(tenantId: string, jobId: string) {
    return this.db.select({
      id: applications.id,
      candidateId: applications.candidateId,
      jobId: applications.jobId,
      stage: applications.stage,
      createdAt: applications.createdAt,
      candidateName: candidates.fullName,
      candidateEmail: candidates.email,
    })
      .from(applications)
      .innerJoin(candidates, eq(applications.candidateId, candidates.id))
      .where(and(eq(applications.tenantId, tenantId), eq(applications.jobId, jobId)));
  }

  async createApplication(values: typeof applications.$inferInsert) {
    const [row] = await this.db.insert(applications).values(values).returning();
    return row;
  }

  async updateApplicationStage(tenantId: string, id: string, stage: any) {
    const [row] = await this.db.update(applications).set({ stage })
      .where(and(eq(applications.tenantId, tenantId), eq(applications.id, id))).returning();
    return row;
  }

  // ── Interviews ───────────────────────────────────────────────────────────

  async createInterview(values: typeof interviews.$inferInsert) {
    const [row] = await this.db.insert(interviews).values(values).returning();
    return row;
  }
}
