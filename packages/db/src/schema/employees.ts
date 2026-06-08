// packages/db/src/schema/employees.ts
import { pgTable, uuid, text, date, timestamp, jsonb, pgEnum, index } from "drizzle-orm/pg-core";
import { tenants, branches, users } from "./iam";

export const employmentStatus = pgEnum("employment_status",
  ["onboarding", "active", "on_notice", "exited"]);

export const departments = pgTable("departments", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  branchId: uuid("branch_id").references(() => branches.id),
  name: text("name").notNull(),
  parentId: uuid("parent_id"),            // self-reference → hierarchy
}, (t) => ({ tenantIdx: index("departments_tenant_idx").on(t.tenantId) }));

export const designations = pgTable("designations", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  title: text("title").notNull(),
  level: text("level"),
});

export const employees = pgTable("employees", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  branchId: uuid("branch_id").references(() => branches.id),
  userId: uuid("user_id").references(() => users.id), // login identity (nullable until invited)
  employeeCode: text("employee_code").notNull(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  departmentId: uuid("department_id").references(() => departments.id),
  designationId: uuid("designation_id").references(() => designations.id),
  managerId: uuid("manager_id"),          // self-reference → reporting line
  dateOfJoining: date("date_of_joining").notNull(),
  dateOfExit: date("date_of_exit"),
  status: employmentStatus("status").default("onboarding").notNull(),
  meta: jsonb("meta").$type<Record<string, unknown>>().default({}).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => ({
  tenantCode: index("employees_tenant_code_idx").on(t.tenantId, t.employeeCode),
  managerIdx: index("employees_manager_idx").on(t.managerId),
}));
