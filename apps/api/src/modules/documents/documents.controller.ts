import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { DocumentsService } from "./documents.service";
import { Tenant } from "../../common/decorators/current-user.decorator";

@ApiTags("documents")
@ApiBearerAuth()
@Controller("documents")
export class DocumentsController {
  constructor(private readonly service: DocumentsService) {}

  @Get()
  list(@Tenant() tenantId: string, @Query("ownerType") ownerType: string, @Query("ownerId") ownerId: string) {
    return this.service.listFor(tenantId, ownerType, ownerId);
  }

  @Get(":id/url")
  signedUrl(@Tenant() tenantId: string, @Param("id") id: string) {
    return this.service.signedUrl(tenantId, id);
  }
}
