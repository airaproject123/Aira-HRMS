import { Global, Injectable, Module } from "@nestjs/common";
import { EventEmitter } from "node:events";

/** Cross-module domain events. Never surfaced to the browser directly. */
export interface DomainEvents {
  leave_applied: { tenantId: string; requestId: string; employeeId: string };
  leave_approved: { tenantId: string; requestId: string; employeeId: string };
  leave_rejected: { tenantId: string; requestId: string; employeeId: string };
  employee_joined: { tenantId: string; employeeId: string };
  payroll_run: { tenantId: string; runId: string };
  payroll_processed: { tenantId: string; runId: string };
}
export type DomainEventName = keyof DomainEvents;

@Injectable()
export class DomainEventBus {
  private readonly emitter = new EventEmitter({ captureRejections: true });

  constructor() {
    this.emitter.setMaxListeners(50);
    this.emitter.on("error", (err) => {
      // eslint-disable-next-line no-console
      console.error("DomainEventBus handler error:", err);
    });
  }

  emit<E extends DomainEventName>(event: E, payload: DomainEvents[E]): void {
    this.emitter.emit(event, payload);
  }

  on<E extends DomainEventName>(event: E, handler: (payload: DomainEvents[E]) => void | Promise<void>): void {
    this.emitter.on(event, (payload) => {
      void Promise.resolve(handler(payload)).catch((err) =>
        // eslint-disable-next-line no-console
        console.error(`handler for ${event} failed:`, err),
      );
    });
  }
}

@Global()
@Module({
  providers: [DomainEventBus],
  exports: [DomainEventBus],
})
export class EventsModule {}
