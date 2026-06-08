import { Body, Controller, Get, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { checkInSchema, checkOutSchema, type CheckInDto, type CheckOutDto } from "@airaos/types";
import { AttendanceService } from "./attendance.service";
import { CurrentUser, Tenant, type AuthUser } from "../../common/decorators/current-user.decorator";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";

@ApiTags("attendance")
@ApiBearerAuth()
@Controller("attendance")
export class AttendanceController {
  constructor(private readonly service: AttendanceService) {}

  @Post("check-in")
  @Permissions("attendance.write")
  checkIn(@CurrentUser() user: AuthUser, @Body(new ZodValidationPipe(checkInSchema)) dto: CheckInDto) {
    return this.service.checkIn(user.tenantId, user.id, dto);
  }

  @Post("check-out")
  @Permissions("attendance.write")
  checkOut(@CurrentUser() user: AuthUser, @Body(new ZodValidationPipe(checkOutSchema)) dto: CheckOutDto) {
    return this.service.checkOut(user.tenantId, user.id, dto);
  }

  @Get("today")
  @Permissions("attendance.read")
  today(@Tenant() tenantId: string) {
    return this.service.today(tenantId);
  }
}
