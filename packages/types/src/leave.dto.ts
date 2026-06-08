import { z } from "zod";
import { isoDate } from "./common";

export const applyLeaveSchema = z.object({
  leaveTypeId: z.string().uuid(),
  fromDate: isoDate,
  toDate: isoDate,
  days: z.number().positive().max(366),
  reason: z.string().max(500).optional(),
}).refine((v) => v.toDate >= v.fromDate, {
  message: "toDate must be on or after fromDate",
  path: ["toDate"],
});
export type ApplyLeaveDto = z.infer<typeof applyLeaveSchema>;

export const decideLeaveSchema = z.object({
  comment: z.string().max(500).optional(),
});
export type DecideLeaveDto = z.infer<typeof decideLeaveSchema>;

export const leaveRequestStatusEnum = z.enum(["pending", "approved", "rejected", "cancelled"]);

export const createLeaveTypeSchema = z.object({
  name: z.string().min(1).max(80),
  code: z.string().min(1).max(20),
  annualQuota: z.number().min(0).max(366),
  isPaid: z.boolean().default(true),
  carryForward: z.number().int().min(0).default(0),
});
export type CreateLeaveTypeDto = z.infer<typeof createLeaveTypeSchema>;

export interface LeaveTypeRow {
  id: string;
  name: string;
  code: string;
  annualQuota: string;
  isPaid: string;
  carryForward: number;
}

export interface LeaveBalanceRow {
  leaveTypeId: string;
  name: string;
  code: string;
  year: number;
  allocated: number;
  used: number;
  available: number;
}

export interface LeaveRequestRow {
  id: string;
  employeeId: string;
  employeeName?: string;
  employeeCode?: string;
  leaveTypeId: string;
  leaveTypeName: string;
  fromDate: string;
  toDate: string;
  days: string;
  reason: string | null;
  status: string;
  createdAt: string;
}
