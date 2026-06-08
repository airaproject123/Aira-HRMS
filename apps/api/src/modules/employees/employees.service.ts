import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import type { CreateEmployeeDto, UpdateEmployeeDto, CreateDepartmentDto, CreateDesignationDto, EmployeeListQuery } from "@airaos/types";
import { DomainEventBus } from "../../events/domain-event-bus";
import { DepartmentsRepository, DesignationsRepository, EmployeesRepository } from "./employees.repository";
import { SupabaseService } from "../../infra/supabase/supabase.service";

@Injectable()
export class EmployeesService {
  constructor(
    private readonly repo: EmployeesRepository,
    private readonly departments: DepartmentsRepository,
    private readonly designations: DesignationsRepository,
    private readonly events: DomainEventBus,
    private readonly supabase: SupabaseService,
  ) {}

  async list(tenantId: string, query: EmployeeListQuery) {
    const offset = (query.page - 1) * query.pageSize;
    const [rows, total] = await Promise.all([
      this.repo.search(tenantId, {
        q: query.q,
        status: query.status,
        limit: query.pageSize,
        offset,
        sort: query.sort,
      }),
      this.repo.count(tenantId, { q: query.q, status: query.status }),
    ]);
    return {
      data: rows,
      meta: {
        total,
        page: query.page,
        pageSize: query.pageSize,
        pageCount: Math.max(1, Math.ceil(total / query.pageSize)),
      },
    };
  }

  async get(tenantId: string, id: string) {
    const emp = await this.repo.findById(tenantId, id);
    if (!emp) throw new NotFoundException("Employee not found");
    return emp;
  }

  async create(tenantId: string, dto: CreateEmployeeDto) {
    const existing = await this.repo.findByCode(tenantId, dto.employeeCode);
    if (existing) throw new BadRequestException("employeeCode already in use");

    // Option 2: Automatically generate the user in Supabase Auth & blast invite email
    const { data: authData, error: authError } = await this.supabase.admin.auth.admin.inviteUserByEmail(dto.email, {
      data: { tenant_id: tenantId, full_name: dto.fullName },
    });
    if (authError) {
      throw new BadRequestException(`Failed to create login account: ${authError.message}`);
    }

    const userId = authData?.user?.id;

    if (userId) {
      // Ensure app_metadata has tenant_id so their JWT gets the claim for RLS
      await this.supabase.admin.auth.admin.updateUserById(userId, {
        app_metadata: { tenant_id: tenantId },
      });
    }

    // Save the employee record with the newly generated Supabase Auth userId
    const emp = await this.repo.insert(tenantId, { ...dto, userId });
    
    if (emp.status === "active") {
      this.events.emit("employee_joined", { tenantId, employeeId: emp.id });
    }
    return emp;
  }

  async update(tenantId: string, id: string, dto: UpdateEmployeeDto) {
    const emp = await this.repo.update(tenantId, id, { ...dto });
    if (!emp) throw new NotFoundException("Employee not found");
    return emp;
  }

  async remove(tenantId: string, id: string) {
    await this.get(tenantId, id);
    await this.repo.softDelete(tenantId, id);
    return { id, deleted: true };
  }

  // departments
  listDepartments(tenantId: string) {
    return this.departments.all(tenantId);
  }
  createDepartment(tenantId: string, dto: CreateDepartmentDto) {
    return this.departments.insert(tenantId, { ...dto });
  }

  // designations
  listDesignations(tenantId: string) {
    return this.designations.all(tenantId);
  }
  createDesignation(tenantId: string, dto: CreateDesignationDto) {
    return this.designations.insert(tenantId, { ...dto });
  }
}
