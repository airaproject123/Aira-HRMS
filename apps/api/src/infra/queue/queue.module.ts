import { Global, Module, Inject, type OnModuleDestroy } from "@nestjs/common";
import { Queue } from "bullmq";
import { Redis } from "ioredis";
import { ENV } from "../../config/config.module";
import type { Env } from "../../config/env";

export const REDIS = Symbol("REDIS");
export const QUEUE_PAYROLL = Symbol("QUEUE_PAYROLL");
export const QUEUE_NOTIFICATIONS = Symbol("QUEUE_NOTIFICATIONS");
export const QUEUE_WORKFLOW = Symbol("QUEUE_WORKFLOW");

export const QUEUE_NAMES = {
  payroll: "payroll",
  notifications: "notifications",
  workflow: "workflow",
} as const;

function makeQueue(connection: Redis, name: string) {
  return new Queue(name, { connection });
}

@Global()
@Module({
  providers: [
    {
      provide: REDIS,
      inject: [ENV],
      useFactory: (env: Env) => new Redis(env.REDIS_URL, { maxRetriesPerRequest: null }),
    },
    { provide: QUEUE_PAYROLL, inject: [REDIS], useFactory: (r: Redis) => makeQueue(r, QUEUE_NAMES.payroll) },
    { provide: QUEUE_NOTIFICATIONS, inject: [REDIS], useFactory: (r: Redis) => makeQueue(r, QUEUE_NAMES.notifications) },
    { provide: QUEUE_WORKFLOW, inject: [REDIS], useFactory: (r: Redis) => makeQueue(r, QUEUE_NAMES.workflow) },
  ],
  exports: [REDIS, QUEUE_PAYROLL, QUEUE_NOTIFICATIONS, QUEUE_WORKFLOW],
})
export class QueueModule implements OnModuleDestroy {
  constructor(@Inject(REDIS) private readonly redis: Redis) {}
  async onModuleDestroy() {
    await this.redis.quit();
  }
}
