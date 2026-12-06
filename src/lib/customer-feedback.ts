import { z } from "zod";

export const customerFeedbackSchema = z.object({
  orderNumber: z.string().trim().min(8).max(64),
  phone: z.string().trim().regex(/^\+269\d{7}$/),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(1000),
});