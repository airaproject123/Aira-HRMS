import { Inject, Injectable, Logger, type OnModuleInit } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { workflows, workflowInstances } from "@airaos/db";
import { DB, type Db } from "../../infra/database/database.module";
import { DomainEventBus } from "../../events/domain-event-bus";
import { NotificationsService } from "../notifications/notifications.service";

/**
 * Config-driven approval engine. A workflow `definition` is ordered steps; each
 * step resolves an approver and carries an SLA. One engine powers leave
 * approval, onboarding, and payroll sign-off — keyed by `trigger`.
 */
@Injectable()
export class WorkflowService implements OnModuleInit {
  private readonly logger = new Logger(WorkflowService.name);

  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly events: DomainEventBus,
    private readonly notifications: NotificationsService,
  ) {}

  onModuleInit() {
    // Start an instance whenever a leave request is applied.
    this.events.on("leave_applied", async ({ tenantId, requestId }) => {
      await this.start(tenantId, "leave_applied", "leave_request", requestId);
    });
    this.events.on("employee_joined", async ({ tenantId, employeeId }) => {
      await this.start(tenantId, "employee_joined", "employee", employeeId);
    });
  }

  /** Create a workflow_instances row for the first matching active workflow. */
  async start(tenantId: string, trigger: string, entityType: string, entityId: string) {
    const [wf] = await this.db.select().from(workflows).where(and(
      eq(workflows.tenantId, tenantId),
      eq(workflows.trigger, trigger),
      eq(workflows.isActive, true),
    )).limit(1);
    if (!wf) {
      this.logger.debug(`no active workflow for trigger ${trigger}; skipping`);
      return null;
    }

    const firstStep = wf.definition.steps[0];
    const [instance] = await this.db.insert(workflowInstances).values({
      tenantId,
      workflowId: wf.id,
      entityType,
      entityId,
      currentStep: firstStep?.id ?? null,
      status: "running",
      history: [{ at: new Date().toISOString(), event: "started", step: firstStep?.id }],
    }).returning();
    return instance;
  }

  /** Advance an instance one step; mark approved on the final step. */
  async advance(tenantId: string, instanceId: string, decision: "approve" | "reject", actorId?: string) {
    const [instance] = await this.db.select().from(workflowInstances)
      .where(and(eq(workflowInstances.tenantId, tenantId), eq(workflowInstances.id, instanceId))).limit(1);
    if (!instance) return null;

    const [wf] = await this.db.select().from(workflows)
      .where(eq(workflows.id, instance.workflowId)).limit(1);
    const steps = wf?.definition.steps ?? [];
    const idx = steps.findIndex((s) => s.id === instance.currentStep);

    if (decision === "reject") {
      return this.close(tenantId, instanceId, "rejected", instance.history, { actorId, step: instance.currentStep });
    }

    const next = steps[idx + 1];
    if (!next) {
      return this.close(tenantId, instanceId, "approved", instance.history, { actorId, step: instance.currentStep });
    }

    const history = [...(instance.history as unknown[]), {
      at: new Date().toISOString(), event: "approved", step: instance.currentStep, actorId,
    }];
    const [updated] = await this.db.update(workflowInstances)
      .set({ currentStep: next.id, history })
      .where(and(eq(workflowInstances.tenantId, tenantId), eq(workflowInstances.id, instanceId))).returning();
    return updated;
  }

  private async close(
    tenantId: string,
    instanceId: string,
    status: "approved" | "rejected" | "escalated",
    history: unknown,
    extra: Record<string, unknown>,
  ) {
    const newHistory = [...(history as unknown[]), { at: new Date().toISOString(), event: status, ...extra }];
    const [updated] = await this.db.update(workflowInstances)
      .set({ status, history: newHistory })
      .where(and(eq(workflowInstances.tenantId, tenantId), eq(workflowInstances.id, instanceId))).returning();
    return updated;
  }

  // ── Definitions CRUD ─────────────────────────────────────────────────────

  listWorkflows(tenantId: string) {
    return this.db.select().from(workflows).where(eq(workflows.tenantId, tenantId)).then(wfs => wfs.map(w => ({ ...w, name: w.key })));
  }

  async createWorkflow(tenantId: string, data: { name: string; trigger: string; isActive: boolean; definition: unknown }) {
    const [wf] = await this.db.insert(workflows).values({
      tenantId,
      key: data.name,
      trigger: data.trigger,
      isActive: data.isActive,
      definition: data.definition as any,
    }).returning();
    return { ...wf, name: wf.key };
  }

  async updateWorkflow(tenantId: string, id: string, data: Partial<{ name: string; trigger: string; isActive: boolean; definition: unknown }>) {
    const updatePayload: any = { ...data };
    if (data.name) { updatePayload.key = data.name; delete updatePayload.name; }
    
    const [wf] = await this.db.update(workflows).set(updatePayload)
      .where(and(eq(workflows.tenantId, tenantId), eq(workflows.id, id))).returning();
    return wf ? { ...wf, name: wf.key } : null;
  }

  // ── Instances List ───────────────────────────────────────────────────────

  listInstances(tenantId: string) {
    return this.db.select().from(workflowInstances).where(eq(workflowInstances.tenantId, tenantId));
  }
}
