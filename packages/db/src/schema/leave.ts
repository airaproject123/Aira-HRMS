// packages/db/src/schema/leave.ts
import { pgTable, uuid, text, date, timestamp, numeric, integer, pgEnum, index } from "drizzle-orm/pg-core";
import { tenants } from "./iam";
import { employees } from "./employees";

export const leaveRequestStatus = pgEnum("leave_request_status",
  ["pending", "approved", "rejected", "cancelled"]);

export const leaveTypes = pgTable("leave_types", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  name: text("name").notNull(),           // Casual, Sick, Earned...
  code: text("code").notNull(),
  annualQuota: numeric("annual_quota", { precision: 6, scale: 2 }).notNull(),
  isPaid: text("is_paid").default("true").notNull(),
  carryForward: integer("carry_forward").default(0).notNull(),
});

export const leaveBalances = pgTable("leave_balances", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  employeeId: uuid("employee_id").notNull().references(() => employees.id),
  leaveTypeId: uuid("leave_type_id").notNull().references(() => leaveTypes.id),
  year: integer("year").notNull(),
  allocated: numeric("allocated", { precision: 6, scale: 2 }).notNull(),
  used: numeric("used", { precision: 6, scale: 2 }).default("0").notNull(),
}, (t) => ({ uq: index("leave_balance_uq").on(t.employeeId, t.leaveTypeId, t.year) }));

export const leaveRequests = pgTable("leave_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  employeeId: uuid("employee_id").notNull().references(() => employees.id),
  leaveTypeId: uuid("leave_type_id").notNull().references(() => leaveTypes.id),
  fromDate: date("from_date").notNull(),
  toDate: date("to_date").notNull(),
  days: numeric("days", { precision: 5, scale: 2 }).notNull(),
  reason: text("reason"),
  status: leaveRequestStatus("status").default("pending").notNull(),
  workflowInstanceId: uuid("workflow_instance_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({ empIdx: index("leave_emp_idx").on(t.employeeId, t.status) }));

export const holidays = pgTable("holidays", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  name: text("name").notNull(),
  date: date("date").notNull(),
});
