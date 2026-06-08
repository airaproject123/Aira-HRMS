import { Module } from "@nestjs/common";
import { EmployeesController } from "./employees.controller";
import { EmployeesService } from "./employees.service";
import { DepartmentsRepository, DesignationsRepository, EmployeesRepository } from "./employees.repository";

@Module({
  controllers: [EmployeesController],
  providers: [EmployeesService, EmployeesRepository, DepartmentsRepository, DesignationsRepository],
  exports: [EmployeesRepository],
})
export class EmployeesModule {}
