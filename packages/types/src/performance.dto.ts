import { z } from "zod";

// ── Database Rows ──────────────────────────────────────────────────────────

export interface KpiRow {
  id: string;
  tenantId: string;
  name: string;
  description: string | null;
  unit: string | null;
}

export interface OkrObjectiveRow {
  id: string;
  tenantId: string;
  employeeId: string | null;
  title: string;
  period: string;
  keyResults: { title: string; target: number; current: number }[];
  createdAt: string | Date;
}

export interface AppraisalCycleRow {
  id: string;
  tenantId: string;
  name: string;
  startDate: string;
  endDate: string;
}

export interface AppraisalRow {
  id: string;
  tenantId: string;
  cycleId: string;
  employeeId: string;
  rating: string | number | null;
  summary: string | null;
  createdAt: string | Date;
}

export interface Feedback360Row {
  id: string;
  tenantId: string;
  appraisalId: string;
  reviewerId: string | null;
  responses: Record<string, unknown> | null;
  createdAt: string | Date;
}

// ── DTOs ───────────────────────────────────────────────────────────────────

export const CreateOkrObjectiveDtoSchema = z.object({
  employeeId: z.string().uuid().optional().nullable(),
  title: z.string().min(1),
  period: z.string().min(1), // e.g., "2026-Q2"
  keyResults: z.array(z.object({
    title: z.string().min(1),
    target: z.number().min(0),
    current: z.number().min(0).default(0),
  })).default([]),
});
export type CreateOkrObjectiveDto = z.infer<typeof CreateOkrObjectiveDtoSchema>;

export const UpdateOkrObjectiveDtoSchema = CreateOkrObjectiveDtoSchema.partial();
export type UpdateOkrObjectiveDto = z.infer<typeof UpdateOkrObjectiveDtoSchema>;

export const CreateAppraisalCycleDtoSchema = z.object({
  name: z.string().min(1),
  startDate: z.string(), // YYYY-MM-DD
  endDate: z.string(),
});
export type CreateAppraisalCycleDto = z.infer<typeof CreateAppraisalCycleDtoSchema>;

export const CreateAppraisalDtoSchema = z.object({
  cycleId: z.string().uuid(),
  employeeId: z.string().uuid(),
  rating: z.number().min(0).max(5).optional().nullable(),
  summary: z.string().optional().nullable(),
});
export type CreateAppraisalDto = z.infer<typeof CreateAppraisalDtoSchema>;

export const SubmitFeedbackDtoSchema = z.object({
  appraisalId: z.string().uuid(),
  responses: z.record(z.unknown()), // e.g., { "communication": 4, "technical": 5, "comments": "..." }
});
export type SubmitFeedbackDto = z.infer<typeof SubmitFeedbackDtoSchema>;
