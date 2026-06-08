import { Inject, Injectable, Logger, type OnModuleInit, type OnModuleDestroy } from "@nestjs/common";
import { Worker } from "bullmq";
import { Redis } from "ioredis";
import { REDIS, QUEUE_NAMES } from "../../infra/queue/queue.module";
import { PayrollService } from "./payroll.service";

/**
 * BullMQ worker for payroll runs. Active in all processes but does the heavy
 * lifting; in production the dedicated `worker` container (main.js --worker)
 * carries the load while the web container also stays subscribed.
 */
@Injectable()
export class PayrollProcessor implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PayrollProcessor.name);
  private worker?: Worker;

  constructor(
    @Inject(REDIS) private readonly redis: Redis,
    private readonly payroll: PayrollService,
  ) {}

  onModuleInit() {
    this.worker = new Worker(
      QUEUE_NAMES.payroll,
      async (job) => {
        const { tenantId, runId } = job.data as { tenantId: string; runId: string };
        this.logger.log(`processing payroll run ${runId} for tenant ${tenantId}`);
        await this.payroll.executeRun(tenantId, runId);
      },
      { connection: this.redis, concurrency: 2 },
    );
    this.worker.on("failed", (job, err) => {
      this.logger.error(`payroll job ${job?.id} failed: ${err.message}`);
    });
  }

  async onModuleDestroy() {
    await this.worker?.close();
  }
}
