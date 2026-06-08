import { z } from "zod";

// ── Payroll Run ──────────────────────────────────────────────────────────────

export const createPayrollRunSchema = z.object({
  periodMonth: z.string().regex(/^\d{4}-\d{2}$/, "expected YYYY-MM"),
});
export type CreatePayrollRunDto = z.infer<typeof createPayrollRunSchema>;

export const payrollRunStatusEnum = z.enum([
  "draft", "processing", "completed", "locked", "failed",
]);

export interface PayrollRunRow {
  id: string;
  tenantId: string;
  periodMonth: string;
  status: string;
  totals: { gross: number; net: number } | null;
  processedAt: string | null;
  lockedAt: string | null;
  createdAt: string;
}

// ── Salary Components ────────────────────────────────────────────────────────

export const componentTypeEnum = z.enum(["earning", "deduction", "statutory"]);
export const calcTypeEnum = z.enum(["fixed", "percentage", "formula", "slab"]);

export const componentRuleSchema = z.object({
  amount: z.number().optional(),
  base: z.string().optional(),
  percent: z.number().optional(),
  expr: z.string().optional(),
  slabs: z.array(z.object({
    upTo: z.number().nullable(),
    rate: z.number(),
    flat: z.number().optional(),
  })).optional(),
  cap: z.number().optional(),
});

export const createSalaryComponentSchema = z.object({
  name: z.string().min(1).max(120),
  code: z.string().min(1).max(40).regex(/^[A-Z0-9_]+$/, "uppercase alphanumeric + underscore"),
  type: componentTypeEnum,
  calcType: calcTypeEnum,
  rule: componentRuleSchema,
  taxable: z.boolean().default(true),
  sequence: z.number().int().min(0).default(0),
});
export type CreateSalaryComponentDto = z.infer<typeof createSalaryComponentSchema>;
export const updateSalaryComponentSchema = createSalaryComponentSchema.partial();
export type UpdateSalaryComponentDto = z.infer<typeof updateSalaryComponentSchema>;

export interface SalaryComponentRow {
  id: string;
  tenantId: string;
  name: string;
  code: string;
  type: string;
  calcType: string;
  rule: Record<string, unknown>;
  taxable: string;
  sequence: string;
}

// ── Salary Structures ────────────────────────────────────────────────────────

export const structureComponentSchema = z.object({
  componentId: z.string().uuid(),
  override: z.record(z.unknown()).optional(),
});

export const createSalaryStructureSchema = z.object({
  employeeId: z.string().uuid(),
  ctcAnnual: z.number().positive(),
  effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "expected YYYY-MM-DD"),
  components: z.array(structureComponentSchema).min(1),
});
export type CreateSalaryStructureDto = z.infer<typeof createSalaryStructureSchema>;
export const updateSalaryStructureSchema = createSalaryStructureSchema.partial().omit({ employeeId: true });
export type UpdateSalaryStructureDto = z.infer<typeof updateSalaryStructureSchema>;

export interface SalaryStructureRow {
  id: string;
  tenantId: string;
  employeeId: string;
  ctcAnnual: string;
  effectiveFrom: string;
  components: { componentId: string; override?: Record<string, unknown> }[];
  createdAt: string;
}

// ── Payslips ─────────────────────────────────────────────────────────────────

export interface PayslipBreakdownLine {
  code: string;
  name: string;
  type: string;
  amount: number;
}

export interface PayslipRow {
  id: string;
  tenantId: string;
  payrollRunId: string;
  employeeId: string;
  gross: string;
  deductions: string;
  net: string;
  lopDays: string;
  breakdown: PayslipBreakdownLine[];
  pdfPath: string | null;
  createdAt: string;
  // joined fields from employee
  employeeName?: string;
  employeeCode?: string;
}
