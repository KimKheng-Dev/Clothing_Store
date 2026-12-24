import { z } from "zod";
import { ORDER_STATUSES } from "../services/orderStatus.js";

export const orderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES, "Invalid order status"),
});

export const pageSchema = z.coerce
  .number("Invalid page")
  .int("Invalid page")
  .min(1, "Invalid page")
  .max(100000, "Invalid page")
  .default(1);
