import { z } from "zod";

// Shared step definition for workflows
export const WorkflowStepSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  approverRole: z.string().optional(),
  slaHours: z.number().optional(),
});
export type WorkflowStep = z.infer<typeof WorkflowStepSchema>;

export const WorkflowDefinitionSchema = z.object({
  steps: z.array(WorkflowStepSchema),
});
export type WorkflowDefinition = z.infer<typeof WorkflowDefinitionSchema>;

// Base Workflow Row (matching DB)
export interface WorkflowRow {
  id: string;
  tenantId: string;
  name: string;
  trigger: string;
  definition: WorkflowDefinition;
  isActive: boolean;
  createdAt: string | Date;
}

// Base Instance Row (matching DB)
export interface WorkflowInstanceRow {
  id: string;
  tenantId: string;
  workflowId: string;
  entityType: string;
  entityId: string;
  status: "running" | "approved" | "rejected" | "escalated";
  currentStep: string | null;
  history: unknown;
  createdAt: string | Date;
}

// Request to create/update workflow definition
export const WorkflowUpsertDtoSchema = z.object({
  name: z.string().min(1),
  trigger: z.string().min(1),
  definition: WorkflowDefinitionSchema,
  isActive: z.boolean().default(true),
});
export type WorkflowUpsertDto = z.infer<typeof WorkflowUpsertDtoSchema>;

// Request to advance/reject
export const WorkflowActionDtoSchema = z.object({
  action: z.enum(["approve", "reject"]),
});
export type WorkflowActionDto = z.infer<typeof WorkflowActionDtoSchema>;
