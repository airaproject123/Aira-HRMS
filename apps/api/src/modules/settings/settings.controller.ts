import { Body, Controller, Get, Patch, Post, UsePipes } from "@nestjs/common";
import { SettingsService } from "./settings.service";
import { Tenant } from "../../common/decorators/current-user.decorator";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { UpdateTenantDtoSchema, CreateBranchDtoSchema } from "@airaos/types";
import type { UpdateTenantDto, CreateBranchDto } from "@airaos/types";

@Controller("settings")
export class SettingsController {
  constructor(private readonly service: SettingsService) {}

  @Get("tenant")
  @Permissions("audit.read") // Let's use audit.read as proxy for admin access for now
  getTenantSettings(@Tenant() tenantId: string) {
    return this.service.getTenantSettings(tenantId);
  }

  @Patch("tenant")
  @Permissions("audit.read")
  @UsePipes(new ZodValidationPipe(UpdateTenantDtoSchema))
  updateTenantSettings(@Tenant() tenantId: string, @Body() body: UpdateTenantDto) {
    return this.service.updateTenantSettings(tenantId, body);
  }

  @Get("branches")
  @Permissions("audit.read")
  listBranches(@Tenant() tenantId: string) {
    return this.service.listBranches(tenantId);
  }

  @Post("branches")
  @Permissions("audit.read")
  @UsePipes(new ZodValidationPipe(CreateBranchDtoSchema))
  createBranch(@Tenant() tenantId: string, @Body() body: CreateBranchDto) {
    return this.service.createBranch(tenantId, body);
  }
}
