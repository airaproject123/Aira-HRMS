import { Injectable, Logger } from "@nestjs/common";
import { StorageService } from "../../infra/storage/storage.service";
import type { PayslipRow } from "@airaos/types";

@Injectable()
export class PayslipPdfService {
  private readonly logger = new Logger(PayslipPdfService.name);

  constructor(private readonly storage: StorageService) {}

  /**
   * Generates a PDF for the given payslip and uploads it to Supabase Storage.
   * Returns the storage path.
   */
  async generateAndUpload(payslip: PayslipRow): Promise<string> {
    const path = `payslips/${payslip.tenantId}/${payslip.payrollRunId}/${payslip.id}.pdf`;
    
    // Stubbed: Uploading a dummy text buffer instead of a real PDF to avoid native module issues locally
    const dummyContent = Buffer.from(
      `Payslip for ${payslip.employeeName ?? "Unknown"}\nNet Pay: INR ${payslip.net}`
    );
    
    const uploadedPath = await this.storage.upload(path, dummyContent, "application/pdf");
    
    this.logger.log(`[STUB] Generated mock PDF for payslip ${payslip.id}`);
    return uploadedPath;
  }
}
