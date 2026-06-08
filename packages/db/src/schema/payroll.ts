// packages/db/src/schema/payroll.ts
import { pgTable, uuid, text, numeric, date, timestamp, jsonb, pgEnum, index } from "drizzle-orm/pg-core";
import { tenants } from "./iam";
import { employees } from "./employees";

export const componentType = pgEnum("component_type", ["earning", "deduction", "statutory"]);
export const calcType = pgEnum("calc_type", ["fixed", "percentage", "formula", "slab"]);
export const payrollRunStatus = pgEnum("payroll_run_status",
  ["draft", "processing", "completed", "locked", "failed"]);

// A reusable, rule-driven component (NOT hardcoded).
export const salaryComponents = pgTable("salary_components", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  name: text("name").notNull(),                 // Basic, HRA, PF, ESI, PT, TDS...
  code: text("code").notNull(),
  type: componentType("type").notNull(),
  calcType: calcType("calc_type").notNull(),
  // rule holds: { base: "BASIC", percent: 12 } | { amount: 1800 } | { slabs: [...] } | { expr: "BASIC*0.5" }
  rule: jsonb("rule").$type<Record<string, unknown>>().notNull(),
  taxable: text("taxable").default("true").notNull(),
  sequence: numeric("sequence").default("0").notNull(),
}, (t) => ({ uq: index("salary_comp_uq").on(t.tenantId, t.code) }));

// Per-employee CTC structure: which components apply + overrides.
export const salaryStructures = pgTable("salary_structures", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  employeeId: uuid("employee_id").notNull().references(() => employees.id),
  ctcAnnual: numeric("ctc_annual", { precision: 14, scale: 2 }).notNull(),
  effectiveFrom: date("effective_from").notNull(),
  components: jsonb("components")
    .$type<{ componentId: string; override?: Record<string, unknown> }[]>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const payrollRuns = pgTable("payroll_runs", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  periodMonth: text("period_month").notNull(),  // "2026-06"
  status: payrollRunStatus("status").default("draft").notNull(),
  totals: jsonb("totals").$type<Record<string, number>>(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
  lockedAt: timestamp("locked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({ uq: index("payroll_run_uq").on(t.tenantId, t.periodMonth) }));

export const payslips = pgTable("payslips", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  payrollRunId: uuid("payroll_run_id").notNull().references(() => payrollRuns.id),
  employeeId: uuid("employee_id").notNull().references(() => employees.id),
  gross: numeric("gross", { precision: 14, scale: 2 }).notNull(),
  deductions: numeric("deductions", { precision: 14, scale: 2 }).notNull(),
  net: numeric("net", { precision: 14, scale: 2 }).notNull(),
  lopDays: numeric("lop_days", { precision: 5, scale: 2 }).default("0").notNull(),
  breakdown: jsonb("breakdown").$type<{ code: string; name: string; type: string; amount: number }[]>().notNull(),
  pdfPath: text("pdf_path"),                     // Supabase Storage key
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({ uq: index("payslip_uq").on(t.payrollRunId, t.employeeId) }));
