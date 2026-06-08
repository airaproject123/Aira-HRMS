import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import {
  createPayrollRunSchema, type CreatePayrollRunDto,
  createSalaryComponentSchema, type CreateSalaryComponentDto,
  updateSalaryComponentSchema, type UpdateSalaryComponentDto,
  createSalaryStructureSchema, type CreateSalaryStructureDto,
  updateSalaryStructureSchema, type UpdateSalaryStructureDto,
} from "@airaos/types";
import { PayrollService } from "./payroll.service";
import { Tenant } from "../../common/decorators/current-user.decorator";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";

@ApiTags("payroll")
@ApiBearerAuth()
@Controller("payroll")
export class PayrollController {
  constructor(private readonly service: PayrollService) {}

  // ── Salary Components ────────────────────────────────────────────────────

  @Get("components")
  @Permissions("payroll.read")
  listComponents(@Tenant() tenantId: string) {
    return this.service.listComponents(tenantId);
  }

  @Post("components")
  @Permissions("payroll.run")
  createComponent(
    @Tenant() tenantId: string,
    @Body(new ZodValidationPipe(createSalaryComponentSchema)) dto: CreateSalaryComponentDto,
  ) {
    return this.service.createComponent(tenantId, dto);
  }

  @Patch("components/:id")
  @Permissions("payroll.run")
  updateComponent(
    @Tenant() tenantId: string,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(updateSalaryComponentSchema)) dto: UpdateSalaryComponentDto,
  ) {
    return this.service.updateComponent(tenantId, id, dto);
  }

  @Delete("components/:id")
  @Permissions("payroll.run")
  deleteComponent(@Tenant() tenantId: string, @Param("id") id: string) {
    return this.service.deleteComponent(tenantId, id);
  }

  // ── Salary Structures ────────────────────────────────────────────────────

  @Get("structures")
  @Permissions("payroll.read")
  listStructures(@Tenant() tenantId: string) {
    return this.service.listStructures(tenantId);
  }

  @Get("structures/:employeeId")
  @Permissions("payroll.read")
  getStructureByEmployee(@Tenant() tenantId: string, @Param("employeeId") employeeId: string) {
    return this.service.getStructureByEmployee(tenantId, employeeId);
  }

  @Post("structures")
  @Permissions("payroll.run")
  createStructure(
    @Tenant() tenantId: string,
    @Body(new ZodValidationPipe(createSalaryStructureSchema)) dto: CreateSalaryStructureDto,
  ) {
    return this.service.createStructure(tenantId, dto);
  }

  @Patch("structures/:id")
  @Permissions("payroll.run")
  updateStructure(
    @Tenant() tenantId: string,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(updateSalaryStructureSchema)) dto: UpdateSalaryStructureDto,
  ) {
    return this.service.updateStructure(tenantId, id, dto);
  }

  // ── Payroll Runs ─────────────────────────────────────────────────────────

  @Get("runs")
  @Permissions("payroll.read")
  listRuns(@Tenant() tenantId: string) {
    return this.service.listRuns(tenantId);
  }

  @Get("runs/:id")
  @Permissions("payroll.read")
  getRun(@Tenant() tenantId: string, @Param("id") id: string) {
    return this.service.getRun(tenantId, id);
  }

  @Post("runs")
  @Permissions("payroll.run")
  createRun(
    @Tenant() tenantId: string,
    @Body(new ZodValidationPipe(createPayrollRunSchema)) dto: CreatePayrollRunDto,
  ) {
    return this.service.createRun(tenantId, dto);
  }

  @Post("runs/:id/process")
  @Permissions("payroll.run")
  process(@Tenant() tenantId: string, @Param("id") id: string) {
    return this.service.process(tenantId, id);
  }

  @Post("runs/:id/lock")
  @Permissions("payroll.lock")
  lock(@Tenant() tenantId: string, @Param("id") id: string) {
    return this.service.lock(tenantId, id);
  }

  // ── Payslips ─────────────────────────────────────────────────────────────

  @Get("runs/:id/payslips")
  @Permissions("payroll.read")
  listPayslips(@Tenant() tenantId: string, @Param("id") runId: string) {
    return this.service.listPayslips(tenantId, runId);
  }
}
