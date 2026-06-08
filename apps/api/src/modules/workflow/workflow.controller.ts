import { Body, Controller, Get, Param, Patch, Post, UsePipes } from "@nestjs/common";
import { WorkflowService } from "./workflow.service";
import { CurrentUser, Tenant, type AuthUser } from "../../common/decorators/current-user.decorator";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { WorkflowUpsertDtoSchema, WorkflowActionDtoSchema } from "@airaos/types";
import type { WorkflowUpsertDto, WorkflowActionDto } from "@airaos/types";

@Controller("workflow")
export class WorkflowController {
  constructor(private readonly workflowService: WorkflowService) {}

  // ── Definitions ──────────────────────────────────────────────────────────

  @Get("definitions")
  @Permissions("workflow.manage")
  listWorkflows(@Tenant() tenantId: string) {
    return this.workflowService.listWorkflows(tenantId);
  }

  @Post("definitions")
  @Permissions("workflow.manage")
  @UsePipes(new ZodValidationPipe(WorkflowUpsertDtoSchema))
  createWorkflow(@Tenant() tenantId: string, @Body() body: WorkflowUpsertDto) {
    return this.workflowService.createWorkflow(tenantId, body);
  }

  @Patch("definitions/:id")
  @Permissions("workflow.manage")
  @UsePipes(new ZodValidationPipe(WorkflowUpsertDtoSchema.partial()))
  updateWorkflow(
    @Tenant() tenantId: string,
    @Param("id") id: string,
    @Body() body: Partial<WorkflowUpsertDto>,
  ) {
    return this.workflowService.updateWorkflow(tenantId, id, body);
  }

  // ── Instances ────────────────────────────────────────────────────────────

  @Get("instances")
  @Permissions("workflow.manage") // Note: normal employees might need to see their own instances, handled later if needed
  listInstances(@Tenant() tenantId: string) {
    return this.workflowService.listInstances(tenantId);
  }

  @Post("instances/:id/action")
  @Permissions("workflow.manage") // For now, admins manage all. In a real system, we'd check if CurrentUser matches the current step's approverRole.
  @UsePipes(new ZodValidationPipe(WorkflowActionDtoSchema))
  async actionInstance(
    @Tenant() tenantId: string,
    @Param("id") id: string,
    @Body() body: WorkflowActionDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.workflowService.advance(tenantId, id, body.action, user.id);
  }
}
