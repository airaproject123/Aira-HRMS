import { Body, Controller, Get, NotFoundException, Param, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { applyLeaveSchema, createLeaveTypeSchema, type ApplyLeaveDto, type CreateLeaveTypeDto } from "@airaos/types";
import { LeaveService } from "./leave.service";
import { EmployeesRepository } from "../employees/employees.repository";
import { CurrentUser, Tenant, type AuthUser } from "../../common/decorators/current-user.decorator";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";

@ApiTags("leave")
@ApiBearerAuth()
@Controller("leave")
export class LeaveController {
  constructor(
    private readonly service: LeaveService,
    private readonly employees: EmployeesRepository,
  ) {}

  private async resolveEmployeeId(user: AuthUser): Promise<string> {
    const emp = await this.employees.findByUserId(user.tenantId, user.id);
    if (!emp) throw new NotFoundException("No employee profile linked to this user");
    return emp.id;
  }

  // --- leave types ---
  @Get("types")
  @Permissions("leave.read")
  listTypes(@Tenant() tenantId: string) {
    return this.service.listTypes(tenantId);
  }

  @Post("types")
  @Permissions("leave.approve")
  createType(@Tenant() tenantId: string, @Body(new ZodValidationPipe(createLeaveTypeSchema)) dto: CreateLeaveTypeDto) {
    return this.service.createType(tenantId, dto);
  }

  // --- balances ---
  @Get("balances/me")
  @Permissions("leave.read")
  async myBalances(@CurrentUser() user: AuthUser) {
    const employeeId = await this.resolveEmployeeId(user);
    return this.service.myBalances(user.tenantId, employeeId);
  }

  // --- requests ---
  @Get("requests/mine")
  @Permissions("leave.read")
  async mine(@CurrentUser() user: AuthUser) {
    const employeeId = await this.resolveEmployeeId(user);
    return this.service.listMine(user.tenantId, employeeId);
  }

  @Get("requests/pending")
  @Permissions("leave.approve")
  pending(@Tenant() tenantId: string) {
    return this.service.listPending(tenantId);
  }

  @Post("requests")
  @Permissions("leave.apply")
  async apply(@CurrentUser() user: AuthUser, @Body(new ZodValidationPipe(applyLeaveSchema)) dto: ApplyLeaveDto) {
    const employeeId = await this.resolveEmployeeId(user);
    return this.service.apply(user.tenantId, employeeId, dto);
  }

  @Post("requests/:id/approve")
  @Permissions("leave.approve")
  approve(@Tenant() tenantId: string, @Param("id") id: string) {
    return this.service.approve(tenantId, id);
  }

  @Post("requests/:id/reject")
  @Permissions("leave.approve")
  reject(@Tenant() tenantId: string, @Param("id") id: string) {
    return this.service.reject(tenantId, id);
  }
}
