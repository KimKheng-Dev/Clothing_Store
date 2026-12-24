import { z } from "zod";

const INVALID_ITEM = "Your cart contains an invalid item";

export const checkoutSchema = z.object({
  items: z
    .array(
      z.object(
        {
          variant: z.object({ variant_id: z.number(INVALID_ITEM).int(INVALID_ITEM).positive(INVALID_ITEM) }, INVALID_ITEM),
          quantity: z.number("Invalid quantity").int("Invalid quantity").positive("Quantity must be at least 1"),
        },
        INVALID_ITEM
      ),
      "Cart is empty"
    )
    .min(1, "Cart is empty"),
  paymentMethod: z.enum(["credit_card", "paypal", "cash_on_delivery"], "Invalid payment method"),
});
