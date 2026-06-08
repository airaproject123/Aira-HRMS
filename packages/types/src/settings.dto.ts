import { z } from "zod";

// ── Database Rows ──────────────────────────────────────────────────────────

export interface TenantRow {
  id: string;
  name: string;
  slug: string;
  settings: Record<string, unknown>;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface BranchRow {
  id: string;
  tenantId: string;
  name: string;
  code: string;
  address: Record<string, unknown> | null;
  geofence: { lat: number; lng: number; radiusMeters: number } | null;
  timezone: string;
  createdAt: string | Date;
}

// ── DTOs ───────────────────────────────────────────────────────────────────

export const UpdateTenantDtoSchema = z.object({
  name: z.string().min(1).optional(),
  slug: z.string().min(1).optional(),
  settings: z.record(z.unknown()).optional(),
});
export type UpdateTenantDto = z.infer<typeof UpdateTenantDtoSchema>;

export const CreateBranchDtoSchema = z.object({
  name: z.string().min(1),
  code: z.string().min(1).max(10),
  timezone: z.string().default("Asia/Kolkata"),
});
export type CreateBranchDto = z.infer<typeof CreateBranchDtoSchema>;
