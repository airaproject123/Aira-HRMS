// packages/db/src/schema/attendance.ts
import { pgTable, uuid, text, timestamp, date, integer, jsonb, pgEnum, index } from "drizzle-orm/pg-core";
import { tenants, branches } from "./iam";
import { employees } from "./employees";

export const attendanceStatus = pgEnum("attendance_status",
  ["present", "late", "half_day", "absent", "on_leave", "holiday", "weekly_off"]);

export const shifts = pgTable("shifts", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  branchId: uuid("branch_id").references(() => branches.id),
  name: text("name").notNull(),
  startTime: text("start_time").notNull(),  // "09:30"
  endTime: text("end_time").notNull(),
  graceMinutes: integer("grace_minutes").default(10).notNull(),
  weeklyOff: jsonb("weekly_off").$type<number[]>().default([0]).notNull(), // 0=Sun
});

export const attendanceLogs = pgTable("attendance_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  branchId: uuid("branch_id").references(() => branches.id),
  employeeId: uuid("employee_id").notNull().references(() => employees.id),
  shiftId: uuid("shift_id").references(() => shifts.id),
  workDate: date("work_date").notNull(),
  checkIn: timestamp("check_in", { withTimezone: true }),
  checkOut: timestamp("check_out", { withTimezone: true }),
  checkInGeo: jsonb("check_in_geo").$type<{ lat: number; lng: number; accuracy?: number }>(),
  checkOutGeo: jsonb("check_out_geo").$type<{ lat: number; lng: number; accuracy?: number }>(),
  status: attendanceStatus("status").default("absent").notNull(),
  workedMinutes: integer("worked_minutes").default(0).notNull(),
  lateMinutes: integer("late_minutes").default(0).notNull(),
  overtimeMinutes: integer("overtime_minutes").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({
  empDate: index("attendance_emp_date_idx").on(t.employeeId, t.workDate),
  tenantDate: index("attendance_tenant_date_idx").on(t.tenantId, t.workDate),
}));
