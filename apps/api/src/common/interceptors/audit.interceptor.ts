import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { Observable, tap } from "rxjs";
import { AuditService } from "../../modules/audit/audit.service";

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Records every state-changing call to the immutable audit_logs table.
 * Insert-only; no update/delete RLS policy exists for that table.
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly audit: AuditService) {}

  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = ctx.switchToHttp().getRequest();
    if (!MUTATING.has(req.method) || !req.user) {
      return next.handle();
    }
    const { user } = req;
    const action = `${req.method} ${req.routeOptions?.url ?? req.url}`;

    return next.handle().pipe(
      tap((result: any) => {
        void this.audit.record({
          tenantId: user.tenantId,
          actorId: user.id,
          action,
          entityType: req.routeOptions?.url ?? "unknown",
          entityId: (result?.data?.id ?? result?.id) as string | undefined,
          after: result?.data ?? result,
          ip: req.ip,
          userAgent: req.headers["user-agent"],
        });
      }),
    );
  }
}
