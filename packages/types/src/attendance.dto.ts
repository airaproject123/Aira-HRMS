import { z } from "zod";
import { geoSchema } from "./common";

export const checkInSchema = z.object({
  geo: geoSchema.optional(),
  shiftId: z.string().uuid().optional(),
});
export type CheckInDto = z.infer<typeof checkInSchema>;

export const checkOutSchema = z.object({
  geo: geoSchema.optional(),
});
export type CheckOutDto = z.infer<typeof checkOutSchema>;

export const attendanceStatusEnum = z.enum([
  "present", "late", "half_day", "absent", "on_leave", "holiday", "weekly_off",
]);
