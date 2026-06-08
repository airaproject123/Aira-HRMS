import { Module } from "@nestjs/common";
import { RecruitmentRepository } from "./recruitment.repository";
import { RecruitmentService } from "./recruitment.service";
import { RecruitmentController } from "./recruitment.controller";

@Module({
  controllers: [RecruitmentController],
  providers: [RecruitmentRepository, RecruitmentService],
  exports: [RecruitmentService],
})
export class RecruitmentModule {}
