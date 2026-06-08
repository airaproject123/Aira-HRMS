import { Inject, Injectable, OnModuleInit } from "@nestjs/common";
import { and, desc, eq, isNull } from "drizzle-orm";
import { notifications } from "@airaos/db";
import { DB, type Db } from "../../infra/database/database.module";
import { RealtimeService } from "../../infra/realtime/realtime.service";
import { DomainEventBus } from "../../events/domain-event-bus";

@Injectable()
export class NotificationsService implements OnModuleInit {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly realtime: RealtimeService,
    private readonly events: DomainEventBus,
  ) {}

  /** Subscribe to domain events that fan out into user notifications. */
  onModuleInit() {
    this.events.on("leave_applied", async ({ tenantId, employeeId, requestId }) => {
      // In a full impl the approver is resolved via the workflow engine.
      await this.create(tenantId, employeeId, {
        type: "leave_applied",
        title: "Leave request submitted",
        body: "Your leave request is pending approval.",
        payload: { requestId },
      });
    });
    this.events.on("leave_approved", async ({ tenantId, employeeId, requestId }) => {
      await this.create(tenantId, employeeId, {
        type: "leave_approved",
        title: "Leave approved",
        payload: { requestId },
      });
    });
    this.events.on("leave_rejected", async ({ tenantId, employeeId, requestId }) => {
      await this.create(tenantId, employeeId, {
        type: "leave_rejected",
        title: "Leave rejected",
        payload: { requestId },
      });
    });
  }

  async create(
    tenantId: string,
    userId: string,
    n: { type: string; title: string; body?: string; payload?: Record<string, unknown> },
  ) {
    const [row] = await this.db.insert(notifications).values({
      tenantId, userId, type: n.type, title: n.title, body: n.body ?? null, payload: n.payload ?? null,
    }).returning();
    await this.realtime.broadcast(tenantId, "notification", { userId, id: row.id });
    return row;
  }

  listForUser(tenantId: string, userId: string, unreadOnly = false) {
    const filter = unreadOnly
      ? and(eq(notifications.tenantId, tenantId), eq(notifications.userId, userId), isNull(notifications.readAt))
      : and(eq(notifications.tenantId, tenantId), eq(notifications.userId, userId));
    return this.db.select().from(notifications).where(filter)
      .orderBy(desc(notifications.createdAt)).limit(50);
  }

  async markRead(tenantId: string, userId: string, id: string) {
    await this.db.update(notifications).set({ readAt: new Date() })
      .where(and(eq(notifications.tenantId, tenantId), eq(notifications.userId, userId), eq(notifications.id, id)));
    return { id, read: true };
  }
}
