import { Controller, Get } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { IamService } from "./iam.service";
import { CurrentUser, type AuthUser } from "../../common/decorators/current-user.decorator";

@ApiTags("iam")
@ApiBearerAuth()
@Controller()
export class IamController {
  constructor(private readonly iam: IamService) {}

  /** GET /api/v1/me — current user + roles + permissions. */
  @Get("me")
  me(@CurrentUser() user: AuthUser) {
    return this.iam.me(user.tenantId, user.id);
  }
}
