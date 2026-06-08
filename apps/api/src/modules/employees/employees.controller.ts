import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import {
  createEmployeeSchema, updateEmployeeSchema, createDepartmentSchema, createDesignationSchema,
  employeeListQuerySchema,
  type CreateEmployeeDto, type UpdateEmployeeDto, type CreateDepartmentDto, type CreateDesignationDto,
  type EmployeeListQuery,
} from "@airaos/types";
import { EmployeesService } from "./employees.service";
import { Tenant } from "../../common/decorators/current-user.decorator";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";

@ApiTags("employees")
@ApiBearerAuth()
@Controller("employees")
export class EmployeesController {
  constructor(private readonly service: EmployeesService) {}

  @Get()
  @Permissions("employee.read")
  list(@Tenant() tenantId: string, @Query(new ZodValidationPipe(employeeListQuerySchema)) query: EmployeeListQuery) {
    return this.service.list(tenantId, query);
  }

  @Get(":id")
  @Permissions("employee.read")
  get(@Tenant() tenantId: string, @Param("id") id: string) {
    return this.service.get(tenantId, id);
  }

  @Post()
  @Permissions("employee.write")
  create(@Tenant() tenantId: string, @Body(new ZodValidationPipe(createEmployeeSchema)) dto: CreateEmployeeDto) {
    return this.service.create(tenantId, dto);
  }

  @Patch(":id")
  @Permissions("employee.write")
  update(
    @Tenant() tenantId: string,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(updateEmployeeSchema)) dto: UpdateEmployeeDto,
  ) {
    return this.service.update(tenantId, id, dto);
  }

  @Delete(":id")
  @Permissions("employee.write")
  remove(@Tenant() tenantId: string, @Param("id") id: string) {
    return this.service.remove(tenantId, id);
  }

  // --- departments ---
  @Get("meta/departments")
  @Permissions("employee.read")
  listDepartments(@Tenant() tenantId: string) {
    return this.service.listDepartments(tenantId);
  }

  @Post("meta/departments")
  @Permissions("employee.write")
  createDepartment(@Tenant() tenantId: string, @Body(new ZodValidationPipe(createDepartmentSchema)) dto: CreateDepartmentDto) {
    return this.service.createDepartment(tenantId, dto);
  }

  // --- designations ---
  @Get("meta/designations")
  @Permissions("employee.read")
  listDesignations(@Tenant() tenantId: string) {
    return this.service.listDesignations(tenantId);
  }

  @Post("meta/designations")
  @Permissions("employee.write")
  createDesignation(@Tenant() tenantId: string, @Body(new ZodValidationPipe(createDesignationSchema)) dto: CreateDesignationDto) {
    return this.service.createDesignation(tenantId, dto);
  }
}
