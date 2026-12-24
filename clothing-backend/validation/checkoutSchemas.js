import { z } from "zod";

const INVALID_ITEM = "Your cart contains an invalid item";
const MAX_LINES = 100;
const MAX_QUANTITY = 1000;

export const checkoutSchema = z.object({
  items: z
    .array(
      z.object(
        {
          variant: z.object({ variant_id: z.number(INVALID_ITEM).int(INVALID_ITEM).positive(INVALID_ITEM) }, INVALID_ITEM),
          quantity: z.number("Invalid quantity").int("Invalid quantity").positive("Quantity must be at least 1").max(MAX_QUANTITY, "Quantity is too high"),
        },
        INVALID_ITEM
      ),
      "Cart is empty"
    )
    .min(1, "Cart is empty")
    .max(MAX_LINES, "Your cart has too many items"),
  paymentMethod: z.enum(["credit_card", "paypal", "cash_on_delivery"], "Invalid payment method"),
  // The total shown to the customer. It is only compared with the real one, never charged.
  expectedTotal: z.number("Invalid total").nonnegative("Invalid total").optional(),
});
