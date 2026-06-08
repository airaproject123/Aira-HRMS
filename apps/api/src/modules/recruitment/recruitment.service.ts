import { Injectable, NotFoundException } from "@nestjs/common";
import { RecruitmentRepository } from "./recruitment.repository";
import type { CreateJobDto, UpdateJobDto, CreateCandidateDto, UpdateApplicationStageDto, ScheduleInterviewDto } from "@airaos/types";

@Injectable()
export class RecruitmentService {
  constructor(private readonly repo: RecruitmentRepository) {}

  // ── Jobs ─────────────────────────────────────────────────────────────────

  listJobs(tenantId: string) {
    return this.repo.listJobs(tenantId);
  }

  getJob(tenantId: string, id: string) {
    return this.repo.getJob(tenantId, id);
  }

  createJob(tenantId: string, dto: CreateJobDto) {
    return this.repo.createJob({
      tenantId,
      title: dto.title,
      departmentId: dto.departmentId ?? null,
      description: dto.description ?? null,
      openings: String(dto.openings),
      status: dto.status,
    });
  }

  async updateJob(tenantId: string, id: string, dto: UpdateJobDto) {
    const job = await this.repo.getJob(tenantId, id);
    if (!job) throw new NotFoundException("Job not found");

    const payload: any = { ...dto };
    if (dto.openings !== undefined) payload.openings = String(dto.openings);

    return this.repo.updateJob(tenantId, id, payload);
  }

  // ── Candidates & Applications ────────────────────────────────────────────

  listCandidates(tenantId: string) {
    return this.repo.listCandidates(tenantId);
  }

  async createCandidate(tenantId: string, dto: CreateCandidateDto) {
    const candidate = await this.repo.createCandidate({
      tenantId,
      fullName: dto.fullName,
      email: dto.email,
      phone: dto.phone ?? null,
    });

    if (dto.jobId) {
      await this.repo.createApplication({
        tenantId,
        jobId: dto.jobId,
        candidateId: candidate.id,
        stage: "applied",
      });
    }

    return candidate;
  }

  listApplicationsForJob(tenantId: string, jobId: string) {
    return this.repo.listApplicationsForJob(tenantId, jobId);
  }

  updateApplicationStage(tenantId: string, applicationId: string, dto: UpdateApplicationStageDto) {
    return this.repo.updateApplicationStage(tenantId, applicationId, dto.stage);
  }

  // ── Interviews ───────────────────────────────────────────────────────────

  scheduleInterview(tenantId: string, applicationId: string, dto: ScheduleInterviewDto) {
    return this.repo.createInterview({
      tenantId,
      applicationId,
      interviewerId: dto.interviewerId ?? null,
      scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : null,
    });
  }
}
