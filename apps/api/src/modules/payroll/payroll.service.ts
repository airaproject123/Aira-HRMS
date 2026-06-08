import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, desc, eq } from "drizzle-orm";
import {
  payrollRuns, payslips, salaryComponents, salaryStructures, employees,
} from "@airaos/db";
import type {
  CreatePayrollRunDto, CreateSalaryComponentDto, UpdateSalaryComponentDto,
  CreateSalaryStructureDto, UpdateSalaryStructureDto,
} from "@airaos/types";
import { DB, type Db } from "../../infra/database/database.module";
import { QUEUE_PAYROLL } from "../../infra/queue/queue.module";
import { DomainEventBus } from "../../events/domain-event-bus";
import { Queue } from "bullmq";
import { runPayroll, type ComponentInput } from "./payroll.engine";
import { PayslipPdfService } from "./payslip-pdf.service";

@Injectable()
export class PayrollService {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(QUEUE_PAYROLL) private readonly queue: Queue,
    private readonly events: DomainEventBus,
    private readonly pdfService: PayslipPdfService,
  ) {}

  // ── Salary Components ────────────────────────────────────────────────────

  listComponents(tenantId: string) {
    return this.db.select().from(salaryComponents)
      .where(eq(salaryComponents.tenantId, tenantId))
      .orderBy(salaryComponents.sequence);
  }

  async createComponent(tenantId: string, dto: CreateSalaryComponentDto) {
    const [row] = await this.db.insert(salaryComponents).values({
      tenantId,
      name: dto.name,
      code: dto.code,
      type: dto.type,
      calcType: dto.calcType,
      rule: dto.rule,
      taxable: String(dto.taxable),
      sequence: String(dto.sequence),
    }).returning();
    return row;
  }

  async updateComponent(tenantId: string, id: string, dto: UpdateSalaryComponentDto) {
    const values: Record<string, unknown> = {};
    if (dto.name !== undefined) values.name = dto.name;
    if (dto.code !== undefined) values.code = dto.code;
    if (dto.type !== undefined) values.type = dto.type;
    if (dto.calcType !== undefined) values.calcType = dto.calcType;
    if (dto.rule !== undefined) values.rule = dto.rule;
    if (dto.taxable !== undefined) values.taxable = String(dto.taxable);
    if (dto.sequence !== undefined) values.sequence = String(dto.sequence);

    const [updated] = await this.db.update(salaryComponents).set(values)
      .where(and(eq(salaryComponents.tenantId, tenantId), eq(salaryComponents.id, id)))
      .returning();
    if (!updated) throw new NotFoundException("Salary component not found");
    return updated;
  }

  async deleteComponent(tenantId: string, id: string) {
    const [deleted] = await this.db.delete(salaryComponents)
      .where(and(eq(salaryComponents.tenantId, tenantId), eq(salaryComponents.id, id)))
      .returning();
    if (!deleted) throw new NotFoundException("Salary component not found");
    return { id, deleted: true };
  }

  // ── Salary Structures ────────────────────────────────────────────────────

  listStructures(tenantId: string) {
    return this.db.select({
      structure: salaryStructures,
      employeeName: employees.fullName,
      employeeCode: employees.employeeCode,
    })
      .from(salaryStructures)
      .leftJoin(employees, eq(salaryStructures.employeeId, employees.id))
      .where(eq(salaryStructures.tenantId, tenantId))
      .orderBy(desc(salaryStructures.createdAt));
  }

  async getStructureByEmployee(tenantId: string, employeeId: string) {
    const [row] = await this.db.select().from(salaryStructures)
      .where(and(eq(salaryStructures.tenantId, tenantId), eq(salaryStructures.employeeId, employeeId)))
      .orderBy(desc(salaryStructures.effectiveFrom))
      .limit(1);
    if (!row) throw new NotFoundException("No salary structure found for this employee");
    return row;
  }

  async createStructure(tenantId: string, dto: CreateSalaryStructureDto) {
    const [row] = await this.db.insert(salaryStructures).values({
      tenantId,
      employeeId: dto.employeeId,
      ctcAnnual: String(dto.ctcAnnual),
      effectiveFrom: dto.effectiveFrom,
      components: dto.components,
    }).returning();
    return row;
  }

  async updateStructure(tenantId: string, id: string, dto: UpdateSalaryStructureDto) {
    const values: Record<string, unknown> = {};
    if (dto.ctcAnnual !== undefined) values.ctcAnnual = String(dto.ctcAnnual);
    if (dto.effectiveFrom !== undefined) values.effectiveFrom = dto.effectiveFrom;
    if (dto.components !== undefined) values.components = dto.components;

    const [updated] = await this.db.update(salaryStructures).set(values)
      .where(and(eq(salaryStructures.tenantId, tenantId), eq(salaryStructures.id, id)))
      .returning();
    if (!updated) throw new NotFoundException("Salary structure not found");
    return updated;
  }

  // ── Payroll Runs ─────────────────────────────────────────────────────────

  async createRun(tenantId: string, dto: CreatePayrollRunDto) {
    const existing = await this.db.select().from(payrollRuns)
      .where(and(eq(payrollRuns.tenantId, tenantId), eq(payrollRuns.periodMonth, dto.periodMonth))).limit(1);
    if (existing.length) throw new BadRequestException("A run already exists for this period");

    const [run] = await this.db.insert(payrollRuns)
      .values({ tenantId, periodMonth: dto.periodMonth, status: "draft" }).returning();
    return run;
  }

  /** Enqueues processing on the BullMQ worker so a large run never blocks the request thread. */
  async process(tenantId: string, runId: string) {
    const run = await this.getRun(tenantId, runId);
    if (run.status === "locked") throw new BadRequestException("Run is locked");

    await this.db.update(payrollRuns).set({ status: "processing" })
      .where(and(eq(payrollRuns.tenantId, tenantId), eq(payrollRuns.id, runId)));

    await this.queue.add("process-run", { tenantId, runId }, {
      jobId: `payroll:${tenantId}:${runId}`,
      removeOnComplete: true,
      attempts: 3,
    });
    this.events.emit("payroll_run", { tenantId, runId });
    return { runId, status: "processing" };
  }

  async lock(tenantId: string, runId: string) {
    const run = await this.getRun(tenantId, runId);
    if (run.status !== "completed") throw new BadRequestException("Only completed runs can be locked");
    const [updated] = await this.db.update(payrollRuns)
      .set({ status: "locked", lockedAt: new Date() })
      .where(and(eq(payrollRuns.tenantId, tenantId), eq(payrollRuns.id, runId))).returning();
    return updated;
  }

  async getRun(tenantId: string, runId: string) {
    const [run] = await this.db.select().from(payrollRuns)
      .where(and(eq(payrollRuns.tenantId, tenantId), eq(payrollRuns.id, runId))).limit(1);
    if (!run) throw new NotFoundException("Payroll run not found");
    return run;
  }

  listRuns(tenantId: string) {
    return this.db.select().from(payrollRuns)
      .where(eq(payrollRuns.tenantId, tenantId))
      .orderBy(desc(payrollRuns.createdAt))
      .limit(100);
  }

  // ── Payslips ─────────────────────────────────────────────────────────────

  async listPayslips(tenantId: string, runId: string) {
    return this.db.select({
      payslip: payslips,
      employeeName: employees.fullName,
      employeeCode: employees.employeeCode,
    })
      .from(payslips)
      .leftJoin(employees, eq(payslips.employeeId, employees.id))
      .where(and(eq(payslips.tenantId, tenantId), eq(payslips.payrollRunId, runId)));
  }

  /**
   * The actual computation, invoked by the worker processor. Iterates employees
   * with an active salary structure, runs the deterministic engine, persists a
   * payslip with the full breakdown, then marks the run completed.
   */
  async executeRun(tenantId: string, runId: string) {
    const components = await this.db.select().from(salaryComponents)
      .where(eq(salaryComponents.tenantId, tenantId));
    const componentById = new Map(components.map((c) => [c.id, c]));

    const structures = await this.db.select().from(salaryStructures)
      .where(eq(salaryStructures.tenantId, tenantId));

    const emps = await this.db.select().from(employees)
      .where(and(eq(employees.tenantId, tenantId), eq(employees.status, "active")));
    const empById = new Map(emps.map((e) => [e.id, e]));

    let grossTotal = 0;
    let netTotal = 0;

    for (const structure of structures) {
      if (!empById.has(structure.employeeId)) continue;

      const componentInputs: ComponentInput[] = structure.components
        .map((ref) => {
          const c = componentById.get(ref.componentId);
          if (!c) return null;
          return {
            code: c.code,
            name: c.name,
            type: c.type,
            calcType: c.calcType,
            rule: { ...(c.rule as object), ...(ref.override ?? {}) },
            sequence: Number(c.sequence),
          } as ComponentInput;
        })
        .filter((c): c is ComponentInput => c !== null);

      // Attendance summary (paid/LOP) would be sourced here; default to a full month.
      const result = runPayroll({
        ctcAnnual: Number(structure.ctcAnnual),
        components: componentInputs,
        paidDaysInMonth: 30,
        lopDays: 0,
      });

      await this.db.insert(payslips).values({
        tenantId,
        payrollRunId: runId,
        employeeId: structure.employeeId,
        gross: String(result.gross),
        deductions: String(result.deductions),
        net: String(result.net),
        lopDays: "0",
        breakdown: result.breakdown,
      }).onConflictDoNothing();

      grossTotal += result.gross;
      netTotal += result.net;
    }

    await this.db.update(payrollRuns).set({
      status: "completed",
      processedAt: new Date(),
      totals: { gross: grossTotal, net: netTotal },
    }).where(and(eq(payrollRuns.tenantId, tenantId), eq(payrollRuns.id, runId)));

    this.events.emit("payroll_processed", { tenantId, runId });
  }
}
