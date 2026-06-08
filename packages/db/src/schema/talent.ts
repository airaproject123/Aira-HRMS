// packages/db/src/schema/talent.ts
// Phase 4 tables (ATS + Performance). Defined now so later phases need no
// destructive migration. All tenant-scoped, same pattern as the rest.
import { pgTable, uuid, text, date, timestamp, numeric, jsonb, pgEnum, index } from "drizzle-orm/pg-core";
import { tenants } from "./iam";
import { employees, departments } from "./employees";

// --- ATS ---
export const jobStatus = pgEnum("job_status", ["open", "on_hold", "closed", "filled"]);
export const applicationStage = pgEnum("application_stage",
  ["applied", "screening", "interview", "offer", "hired", "rejected"]);

export const jobs = pgTable("jobs", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  title: text("title").notNull(),
  departmentId: uuid("department_id").references(() => departments.id),
  description: text("description"),
  openings: numeric("openings").default("1").notNull(),
  status: jobStatus("status").default("open").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({ tenantIdx: index("jobs_tenant_idx").on(t.tenantId) }));

export const candidates = pgTable("candidates", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  resumeStorageKey: text("resume_storage_key"),
  // parsed: output of the in-house resume parser (skills, experience, education)
  parsed: jsonb("parsed").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({ tenantIdx: index("candidates_tenant_idx").on(t.tenantId) }));

export const applications = pgTable("applications", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  jobId: uuid("job_id").notNull().references(() => jobs.id),
  candidateId: uuid("candidate_id").notNull().references(() => candidates.id),
  stage: applicationStage("stage").default("applied").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({ jobIdx: index("applications_job_idx").on(t.jobId, t.stage) }));

export const interviews = pgTable("interviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  applicationId: uuid("application_id").notNull().references(() => applications.id),
  interviewerId: uuid("interviewer_id").references(() => employees.id),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  feedback: jsonb("feedback").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const offerLetters = pgTable("offer_letters", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  applicationId: uuid("application_id").notNull().references(() => applications.id),
  ctcAnnual: numeric("ctc_annual", { precision: 14, scale: 2 }).notNull(),
  joiningDate: date("joining_date"),
  storageKey: text("storage_key"),
  status: text("status").default("draft").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// --- Performance ---
export const kpis = pgTable("kpis", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  name: text("name").notNull(),
  description: text("description"),
  unit: text("unit"),
});

export const okrObjectives = pgTable("okr_objectives", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  employeeId: uuid("employee_id").references(() => employees.id),
  title: text("title").notNull(),
  period: text("period").notNull(),          // "2026-Q2"
  keyResults: jsonb("key_results").$type<{ title: string; target: number; current: number }[]>().default([]).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const appraisalCycles = pgTable("appraisal_cycles", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  name: text("name").notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
});

export const appraisals = pgTable("appraisals", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  cycleId: uuid("cycle_id").notNull().references(() => appraisalCycles.id),
  employeeId: uuid("employee_id").notNull().references(() => employees.id),
  rating: numeric("rating", { precision: 4, scale: 2 }),
  summary: text("summary"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const feedback360 = pgTable("feedback_360", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  appraisalId: uuid("appraisal_id").notNull().references(() => appraisals.id),
  reviewerId: uuid("reviewer_id").references(() => employees.id),
  responses: jsonb("responses").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
