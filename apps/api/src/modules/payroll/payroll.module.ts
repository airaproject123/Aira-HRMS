import { Module } from "@nestjs/common";
import { PayrollController } from "./payroll.controller";
import { PayrollService } from "./payroll.service";
import { PayrollProcessor } from "./payroll.processor";
import { PayslipPdfService } from "./payslip-pdf.service";

@Module({
  controllers: [PayrollController],
  providers: [PayrollService, PayrollProcessor, PayslipPdfService],
  exports: [PayrollService],
})
export class PayrollModule {}
