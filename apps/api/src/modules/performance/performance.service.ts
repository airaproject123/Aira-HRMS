import { Injectable, NotFoundException } from "@nestjs/common";
import { PerformanceRepository } from "./performance.repository";
import type { 
  CreateOkrObjectiveDto, 
  UpdateOkrObjectiveDto, 
  CreateAppraisalCycleDto, 
  CreateAppraisalDto, 
  SubmitFeedbackDto 
} from "@airaos/types";

@Injectable()
export class PerformanceService {
  constructor(private readonly repo: PerformanceRepository) {}

  // ── OKRs ─────────────────────────────────────────────────────────────────

  listOkrs(tenantId: string) {
    return this.repo.listOkrs(tenantId);
  }

  createOkr(tenantId: string, dto: CreateOkrObjectiveDto) {
    return this.repo.createOkr({
      tenantId,
      employeeId: dto.employeeId ?? null,
      title: dto.title,
      period: dto.period,
      keyResults: dto.keyResults,
    });
  }

  async updateOkr(tenantId: string, id: string, dto: UpdateOkrObjectiveDto) {
    const okr = await this.repo.getOkr(tenantId, id);
    if (!okr) throw new NotFoundException("OKR not found");

    return this.repo.updateOkr(tenantId, id, {
      title: dto.title,
      period: dto.period,
      keyResults: dto.keyResults,
    });
  }

  // ── Appraisals ───────────────────────────────────────────────────────────

  listAppraisalCycles(tenantId: string) {
    return this.repo.listAppraisalCycles(tenantId);
  }

  createAppraisalCycle(tenantId: string, dto: CreateAppraisalCycleDto) {
    return this.repo.createAppraisalCycle({
      tenantId,
      name: dto.name,
      startDate: dto.startDate,
      endDate: dto.endDate,
    });
  }

  listAppraisalsByCycle(tenantId: string, cycleId: string) {
    return this.repo.listAppraisalsByCycle(tenantId, cycleId);
  }

  createAppraisal(tenantId: string, dto: CreateAppraisalDto) {
    return this.repo.createAppraisal({
      tenantId,
      cycleId: dto.cycleId,
      employeeId: dto.employeeId,
      rating: dto.rating ? String(dto.rating) : null,
      summary: dto.summary ?? null,
    });
  }

  // ── 360 Feedback ─────────────────────────────────────────────────────────

  getFeedbackForAppraisal(tenantId: string, appraisalId: string) {
    return this.repo.getFeedbackForAppraisal(tenantId, appraisalId);
  }

  submitFeedback(tenantId: string, reviewerId: string, dto: SubmitFeedbackDto) {
    return this.repo.createFeedback({
      tenantId,
      appraisalId: dto.appraisalId,
      reviewerId,
      responses: dto.responses,
    });
  }
}
