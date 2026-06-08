import { Injectable, Logger } from "@nestjs/common";

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  async sendEmail(to: string, subject: string, body: string, attachments?: { filename: string; path: string }[]) {
    // Stubbed out for now as requested. Avoids blocking on SMTP credentials.
    this.logger.log(`[STUB] Sending email to ${to}`);
    this.logger.log(`Subject: ${subject}`);
    this.logger.debug(`Body: ${body.slice(0, 100)}...`);
    if (attachments && attachments.length > 0) {
      this.logger.debug(`Attachments: ${attachments.map(a => a.filename).join(', ')}`);
    }
    
    // In production, this would use nodemailer
    // const transporter = nodemailer.createTransport({ ... });
    // await transporter.sendMail({ from, to, subject, html: body, attachments });
  }
}
