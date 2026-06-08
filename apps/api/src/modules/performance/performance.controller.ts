import { Body, Controller, Get, Param, Patch, Post, UsePipes } from "@nestjs/common";
import { PerformanceService } from "./performance.service";
import { CurrentUser, Tenant, type AuthUser } from "../../common/decorators/current-user.decorator";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import {
  CreateOkrObjectiveDtoSchema,
  UpdateOkrObjectiveDtoSchema,
  CreateAppraisalCycleDtoSchema,
  CreateAppraisalDtoSchema,
  SubmitFeedbackDtoSchema,
} from "@airaos/types";
import type {
  CreateOkrObjectiveDto,
  UpdateOkrObjectiveDto,
  CreateAppraisalCycleDto,
  CreateAppraisalDto,
  SubmitFeedbackDto,
} from "@airaos/types";

@Controller("performance")
export class PerformanceController {
  constructor(private readonly service: PerformanceService) {}

  // ── OKRs ─────────────────────────────────────────────────────────────────

  @Get("okrs")
  @Permissions("performance.manage") // For demo, managers see all
  listOkrs(@Tenant() tenantId: string) {
    return this.service.listOkrs(tenantId);
  }

  @Post("okrs")
  @Permissions("performance.manage")
  @UsePipes(new ZodValidationPipe(CreateOkrObjectiveDtoSchema))
  createOkr(@Tenant() tenantId: string, @Body() body: CreateOkrObjectiveDto) {
    return this.service.createOkr(tenantId, body);
  }

  @Patch("okrs/:id")
  @Permissions("performance.manage")
  @UsePipes(new ZodValidationPipe(UpdateOkrObjectiveDtoSchema))
  updateOkr(@Tenant() tenantId: string, @Param("id") id: string, @Body() body: UpdateOkrObjectiveDto) {
    return this.service.updateOkr(tenantId, id, body);
  }

  // ── Appraisals ───────────────────────────────────────────────────────────

  @Get("appraisal-cycles")
  @Permissions("performance.manage")
  listCycles(@Tenant() tenantId: string) {
    return this.service.listAppraisalCycles(tenantId);
  }

  @Post("appraisal-cycles")
  @Permissions("performance.manage")
  @UsePipes(new ZodValidationPipe(CreateAppraisalCycleDtoSchema))
  createCycle(@Tenant() tenantId: string, @Body() body: CreateAppraisalCycleDto) {
    return this.service.createAppraisalCycle(tenantId, body);
  }

  @Get("appraisal-cycles/:cycleId/appraisals")
  @Permissions("performance.manage")
  listAppraisals(@Tenant() tenantId: string, @Param("cycleId") cycleId: string) {
    return this.service.listAppraisalsByCycle(tenantId, cycleId);
  }

  @Post("appraisals")
  @Permissions("performance.manage")
  @UsePipes(new ZodValidationPipe(CreateAppraisalDtoSchema))
  createAppraisal(@Tenant() tenantId: string, @Body() body: CreateAppraisalDto) {
    return this.service.createAppraisal(tenantId, body);
  }

  // ── 360 Feedback ─────────────────────────────────────────────────────────

  @Get("appraisals/:id/feedback")
  @Permissions("performance.manage")
  getFeedback(@Tenant() tenantId: string, @Param("id") id: string) {
    return this.service.getFeedbackForAppraisal(tenantId, id);
  }

  @Post("appraisals/:id/feedback")
  @Permissions("performance.manage") // Should technically allow 'performance.read' if employee is submitting
  @UsePipes(new ZodValidationPipe(SubmitFeedbackDtoSchema))
  submitFeedback(
    @Tenant() tenantId: string,
    @Param("id") id: string,
    @Body() body: SubmitFeedbackDto,
    @CurrentUser() user: AuthUser,
  ) {
    // Override the ID in body to match route
    body.appraisalId = id;
    return this.service.submitFeedback(tenantId, user.id, body);
  }
}
