import { z } from "zod";

export const JobStatusEnum = z.enum(["open", "on_hold", "closed", "filled"]);
export const ApplicationStageEnum = z.enum(["applied", "screening", "interview", "offer", "hired", "rejected"]);

// ── Database Rows ──────────────────────────────────────────────────────────

export interface JobRow {
  id: string;
  tenantId: string;
  title: string;
  departmentId: string | null;
  description: string | null;
  openings: string | number;
  status: z.infer<typeof JobStatusEnum>;
  createdAt: string | Date;
}

export interface CandidateRow {
  id: string;
  tenantId: string;
  fullName: string;
  email: string;
  phone: string | null;
  resumeStorageKey: string | null;
  parsed: Record<string, unknown> | null;
  createdAt: string | Date;
}

export interface ApplicationRow {
  id: string;
  tenantId: string;
  jobId: string;
  candidateId: string;
  stage: z.infer<typeof ApplicationStageEnum>;
  createdAt: string | Date;
}

export interface InterviewRow {
  id: string;
  tenantId: string;
  applicationId: string;
  interviewerId: string | null;
  scheduledAt: string | Date | null;
  feedback: Record<string, unknown> | null;
  createdAt: string | Date;
}

// ── DTOs ───────────────────────────────────────────────────────────────────

export const CreateJobDtoSchema = z.object({
  title: z.string().min(1),
  departmentId: z.string().uuid().optional().nullable(),
  description: z.string().optional().nullable(),
  openings: z.number().min(1).default(1),
  status: JobStatusEnum.default("open"),
});
export type CreateJobDto = z.infer<typeof CreateJobDtoSchema>;

export const UpdateJobDtoSchema = CreateJobDtoSchema.partial();
export type UpdateJobDto = z.infer<typeof UpdateJobDtoSchema>;

export const CreateCandidateDtoSchema = z.object({
  fullName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional().nullable(),
  jobId: z.string().uuid().optional(), // If provided, creates an application immediately
});
export type CreateCandidateDto = z.infer<typeof CreateCandidateDtoSchema>;

export const UpdateApplicationStageDtoSchema = z.object({
  stage: ApplicationStageEnum,
});
export type UpdateApplicationStageDto = z.infer<typeof UpdateApplicationStageDtoSchema>;

export const ScheduleInterviewDtoSchema = z.object({
  interviewerId: z.string().uuid().optional(),
  scheduledAt: z.string().datetime().optional(),
});
export type ScheduleInterviewDto = z.infer<typeof ScheduleInterviewDtoSchema>;
