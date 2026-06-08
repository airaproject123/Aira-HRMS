import { Module } from "@nestjs/common";
import { LeaveController } from "./leave.controller";
import { LeaveService } from "./leave.service";
import { LeaveBalanceRepository, LeaveRepository, LeaveTypesRepository } from "./leave.repository";
import { EmployeesModule } from "../employees/employees.module";

@Module({
  imports: [EmployeesModule],
  controllers: [LeaveController],
  providers: [LeaveService, LeaveRepository, LeaveBalanceRepository, LeaveTypesRepository],
  exports: [LeaveService],
})
export class LeaveModule {}
