import { Module } from "@nestjs/common";
import { PerformanceRepository } from "./performance.repository";
import { PerformanceService } from "./performance.service";
import { PerformanceController } from "./performance.controller";

@Module({
  controllers: [PerformanceController],
  providers: [PerformanceRepository, PerformanceService],
  exports: [PerformanceService],
})
export class PerformanceModule {}
