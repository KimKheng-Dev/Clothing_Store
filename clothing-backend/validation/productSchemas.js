import { z } from "zod";

export const CATEGORIES = ["Men", "Women", "Girls", "Boys", "Accessories"];

const MAX_PRICE = 99999999.99; // DECIMAL(10,2)
const MAX_STOCK = 2147483647; // INT

// Forms send numbers as text. A blank must be an error here, not become 0.
const numberFromForm = (message) =>
  z.union([z.number(), z.string().trim().min(1).transform(Number).pipe(z.number())], message);

const requiredText = (label, maxLength) =>
  z
    .string(`${label} is required`)
    .trim()
    .min(1, `${label} is required`)
    .max(maxLength, `${label} must be at most ${maxLength} characters`);

const variantSchema = z.object({
  variant_id: z.number("Invalid variant").int("Invalid variant").positive("Invalid variant").optional(),
  // The stock the edit form loaded, so a sale made since then is not overwritten.
  original_stock: z.number("Invalid stock").int("Invalid stock").min(0, "Invalid stock").optional(),
  size: requiredText("Size", 20),
  color: requiredText("Color", 30),
  price: numberFromForm("Price must be a number, 0 or more").pipe(
    z.number().min(0, "Price must be a number, 0 or more").max(MAX_PRICE, "Price is too high")
  ),
  stock: numberFromForm("Stock must be a whole number, 0 or more").pipe(
    z
      .number()
      .int("Stock must be a whole number, 0 or more")
      .min(0, "Stock must be a whole number, 0 or more")
      .max(MAX_STOCK, "Stock is too high")
  ),
});

export const categorySchema = z.enum(CATEGORIES, "Invalid category");

export const productSchema = z.object({
  product_name: requiredText("Product name", 100),
  category: categorySchema,
  image_url: z.string("Image URL must be text").trim().max(255, "Image URL is too long").nullish(),
  description: z.string("Description must be text").max(5000, "Description is too long").nullish(),
  variants: z.array(variantSchema, "At least one variant is required").min(1, "At least one variant is required"),
});
