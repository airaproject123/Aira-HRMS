import { Module } from "@nestjs/common";
import { APP_GUARD, APP_INTERCEPTOR } from "@nestjs/core";

import { ConfigModule } from "./config/config.module";
import { InfraModule } from "./infra/infra.module";
import { EventsModule } from "./events/domain-event-bus";

import { SupabaseAuthGuard } from "./common/guards/supabase-auth.guard";
import { RbacGuard } from "./common/guards/rbac.guard";
import { AuditInterceptor } from "./common/interceptors/audit.interceptor";

import { AppController } from "./app.controller";
import { IamModule } from "./modules/iam/iam.module";
import { AuditModule } from "./modules/audit/audit.module";
import { NotificationsModule } from "./modules/notifications/notifications.module";
import { EmployeesModule } from "./modules/employees/employees.module";
import { AttendanceModule } from "./modules/attendance/attendance.module";
import { LeaveModule } from "./modules/leave/leave.module";
import { PayrollModule } from "./modules/payroll/payroll.module";
import { WorkflowModule } from "./modules/workflow/workflow.module";
import { DocumentsModule } from "./modules/documents/documents.module";
import { RecruitmentModule } from "./modules/recruitment/recruitment.module";
import { PerformanceModule } from "./modules/performance/performance.module";
import { SettingsModule } from "./modules/settings/settings.module";

@Module({
  imports: [
    ConfigModule,
    InfraModule,
    EventsModule,
    // Global cross-cutting modules
    IamModule,
    AuditModule,
    NotificationsModule,
    // Domain modules
    EmployeesModule,
    AttendanceModule,
    LeaveModule,
    PayrollModule,
    WorkflowModule,
    DocumentsModule,
    RecruitmentModule,
    PerformanceModule,
    SettingsModule,
  ],
  controllers: [AppController],
  providers: [
    // Order matters: authn before authz.
    { provide: APP_GUARD, useClass: SupabaseAuthGuard },
    { provide: APP_GUARD, useClass: RbacGuard },
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
  ],
})
export class AppModule {}
