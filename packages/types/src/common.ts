import { z } from "zod";

/** Response envelope: { data, meta }; errors { error: { code, message, details } }. */
export const metaSchema = z.object({
  cursor: z.string().nullish(),
  nextCursor: z.string().nullish(),
  total: z.number().int().nonnegative().optional(),
}).partial();
export type Meta = z.infer<typeof metaSchema>;

export function envelope<T extends z.ZodTypeAny>(data: T) {
  return z.object({ data, meta: metaSchema.optional() });
}

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});
export type ApiError = z.infer<typeof apiErrorSchema>;

/** List query: cursor pagination + filtering + sorting (?sort=-createdAt). */
export const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().optional(),
  sort: z.string().optional(),
  q: z.string().optional(),
});
export type ListQuery = z.infer<typeof listQuerySchema>;

export const uuid = z.string().uuid();
export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "expected YYYY-MM-DD");
export const geoSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  accuracy: z.number().nonnegative().optional(),
});
export type Geo = z.infer<typeof geoSchema>;
