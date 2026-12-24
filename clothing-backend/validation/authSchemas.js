import { z } from "zod";

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72; // bcrypt ignores everything after this

const emailSchema = z.string("Email is required").trim().max(100, "Email is too long").pipe(z.email("Please enter a valid email address"));

const blankToNull = (value) => (typeof value === "string" && value.trim() === "" ? null : value);

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string("Password is required").min(1, "Password is required"),
});

export const registerSchema = z.object({
  full_name: z.string("Full name is required").trim().min(1, "Full name is required").max(100, "Full name is too long"),
  email: emailSchema,
  password: z
    .string("Password is required")
    .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
    .refine((value) => Buffer.byteLength(value) <= MAX_PASSWORD_BYTES, "Password is too long"),
  gender: z.preprocess(blankToNull, z.enum(["Male", "Female", "Other"], "Please choose a valid gender").nullish()),
  phone: z.preprocess(
    blankToNull,
    z
      .string("Phone number must be text")
      .trim()
      .max(20, "Phone number is too long")
      .regex(/^[0-9+-]+$/, "Phone number can only contain digits, + and -")
      .nullish()
  ),
  address: z.preprocess(blankToNull, z.string("Address must be text").trim().max(500, "Address is too long").nullish()),
});
