import { Body, Controller, Get, Param, Patch, Post, Put, UsePipes } from "@nestjs/common";
import { RecruitmentService } from "./recruitment.service";
import { Tenant } from "../../common/decorators/current-user.decorator";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import {
  CreateJobDtoSchema,
  UpdateJobDtoSchema,
  CreateCandidateDtoSchema,
  UpdateApplicationStageDtoSchema,
  ScheduleInterviewDtoSchema,
} from "@airaos/types";
import type {
  CreateJobDto,
  UpdateJobDto,
  CreateCandidateDto,
  UpdateApplicationStageDto,
  ScheduleInterviewDto,
} from "@airaos/types";

@Controller("recruitment")
export class RecruitmentController {
  constructor(private readonly service: RecruitmentService) {}

  // ── Jobs ─────────────────────────────────────────────────────────────────

  @Get("jobs")
  @Permissions("recruitment.manage")
  listJobs(@Tenant() tenantId: string) {
    return this.service.listJobs(tenantId);
  }

  @Post("jobs")
  @Permissions("recruitment.manage")
  @UsePipes(new ZodValidationPipe(CreateJobDtoSchema))
  createJob(@Tenant() tenantId: string, @Body() body: CreateJobDto) {
    return this.service.createJob(tenantId, body);
  }

  @Patch("jobs/:id")
  @Permissions("recruitment.manage")
  @UsePipes(new ZodValidationPipe(UpdateJobDtoSchema))
  updateJob(@Tenant() tenantId: string, @Param("id") id: string, @Body() body: UpdateJobDto) {
    return this.service.updateJob(tenantId, id, body);
  }

  // ── Candidates & Applications ────────────────────────────────────────────

  @Get("candidates")
  @Permissions("recruitment.manage")
  listCandidates(@Tenant() tenantId: string) {
    return this.service.listCandidates(tenantId);
  }

  @Post("candidates")
  @Permissions("recruitment.manage")
  @UsePipes(new ZodValidationPipe(CreateCandidateDtoSchema))
  createCandidate(@Tenant() tenantId: string, @Body() body: CreateCandidateDto) {
    return this.service.createCandidate(tenantId, body);
  }

  @Get("jobs/:jobId/applications")
  @Permissions("recruitment.manage")
  listApplications(@Tenant() tenantId: string, @Param("jobId") jobId: string) {
    return this.service.listApplicationsForJob(tenantId, jobId);
  }

  @Patch("applications/:id/stage")
  @Permissions("recruitment.manage")
  @UsePipes(new ZodValidationPipe(UpdateApplicationStageDtoSchema))
  updateApplicationStage(
    @Tenant() tenantId: string,
    @Param("id") id: string,
    @Body() body: UpdateApplicationStageDto,
  ) {
    return this.service.updateApplicationStage(tenantId, id, body);
  }

  // ── Interviews ───────────────────────────────────────────────────────────

  @Post("applications/:id/interviews")
  @Permissions("ats.manage")
  @UsePipes(new ZodValidationPipe(ScheduleInterviewDtoSchema))
  scheduleInterview(
    @Tenant() tenantId: string,
    @Param("id") id: string,
    @Body() body: ScheduleInterviewDto,
  ) {
    return this.service.scheduleInterview(tenantId, id, body);
  }
}
