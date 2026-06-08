import { z } from "zod";
import { isoDate } from "./common";

export const employmentStatusEnum = z.enum(["onboarding", "active", "on_notice", "exited"]);

export const createEmployeeSchema = z.object({
  employeeCode: z.string().min(1).max(40),
  fullName: z.string().min(1).max(160),
  email: z.string().email(),
  phone: z.string().max(20).optional(),
  branchId: z.string().uuid().optional(),
  departmentId: z.string().uuid().optional(),
  designationId: z.string().uuid().optional(),
  managerId: z.string().uuid().optional(),
  dateOfJoining: isoDate,
  status: employmentStatusEnum.default("onboarding"),
  meta: z.record(z.unknown()).optional(),
});
export type CreateEmployeeDto = z.infer<typeof createEmployeeSchema>;

export const updateEmployeeSchema = createEmployeeSchema.partial();
export type UpdateEmployeeDto = z.infer<typeof updateEmployeeSchema>;

export const createDepartmentSchema = z.object({
  name: z.string().min(1).max(120),
  branchId: z.string().uuid().optional(),
  parentId: z.string().uuid().optional(),
});
export type CreateDepartmentDto = z.infer<typeof createDepartmentSchema>;

export const createDesignationSchema = z.object({
  title: z.string().min(1).max(120),
  level: z.string().max(40).optional(),
});
export type CreateDesignationDto = z.infer<typeof createDesignationSchema>;

export const employeeSortFields = ["createdAt", "fullName", "employeeCode", "status", "dateOfJoining"] as const;

export const employeeListQuerySchema = z.object({
  q: z.string().optional(),
  status: employmentStatusEnum.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  sort: z.string().optional(), // e.g. "-createdAt" (desc) or "fullName" (asc)
});
export type EmployeeListQuery = z.infer<typeof employeeListQuerySchema>;

export interface EmployeeRow {
  id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: string;
  dateOfJoining: string;
  departmentId: string | null;
  designationId: string | null;
  createdAt: string;
}
