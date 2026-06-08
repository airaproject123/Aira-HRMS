import { Injectable, NotFoundException } from "@nestjs/common";
import { SettingsRepository } from "./settings.repository";
import type { UpdateTenantDto, CreateBranchDto } from "@airaos/types";

@Injectable()
export class SettingsService {
  constructor(private readonly repo: SettingsRepository) {}

  async getTenantSettings(tenantId: string) {
    const tenant = await this.repo.getTenant(tenantId);
    if (!tenant) throw new NotFoundException("Tenant not found");
    return tenant;
  }

  updateTenantSettings(tenantId: string, dto: UpdateTenantDto) {
    return this.repo.updateTenant(tenantId, {
      name: dto.name,
      slug: dto.slug,
      settings: dto.settings,
    });
  }

  listBranches(tenantId: string) {
    return this.repo.listBranches(tenantId);
  }

  createBranch(tenantId: string, dto: CreateBranchDto) {
    return this.repo.createBranch({
      tenantId,
      name: dto.name,
      code: dto.code,
      timezone: dto.timezone,
    });
  }
}
