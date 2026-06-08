import { Controller, Get } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Public } from "./common/decorators/permissions.decorator";

@ApiTags("health")
@Controller()
export class AppController {
  @Public()
  @Get("health")
  health() {
    return { status: "ok", service: "airaos-hrms-api", ts: new Date().toISOString() };
  }
}
