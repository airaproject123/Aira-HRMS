import { Inject, Injectable, Logger } from "@nestjs/common";
import { and, desc, eq } from "drizzle-orm";
import { auditLogs } from "@airaos/db";
import { DB, type Db } from "../../infra/database/database.module";

export interface AuditRecord {
  tenantId: string;
  actorId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  before?: unknown;
  after?: unknown;
  ip?: string;
  userAgent?: string;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(@Inject(DB) private readonly db: Db) {}

  /** Insert-only. Failures are logged but never block the request. */
  async record(rec: AuditRecord): Promise<void> {
    try {
      await this.db.insert(auditLogs).values({
        tenantId: rec.tenantId,
        actorId: rec.actorId ?? null,
        action: rec.action,
        entityType: rec.entityType,
        entityId: rec.entityId ?? null,
        before: rec.before ?? null,
        after: rec.after ?? null,
        ip: rec.ip ?? null,
        userAgent: rec.userAgent ?? null,
      });
    } catch (err) {
      this.logger.warn(`audit write failed: ${String(err)}`);
    }
  }

  async listForEntity(tenantId: string, entityType: string, entityId: string) {
    return this.db.select().from(auditLogs)
      .where(and(
        eq(auditLogs.tenantId, tenantId),
        eq(auditLogs.entityType, entityType),
        eq(auditLogs.entityId, entityId),
      ))
      .orderBy(desc(auditLogs.createdAt))
      .limit(100);
  }
}
