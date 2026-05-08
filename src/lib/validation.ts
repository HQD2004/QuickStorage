import { z } from "zod";

const inventoryIdSchema = z
  .string()
  .trim()
  .min(1, "Inventory ID is required.")
  .max(64, "Inventory ID is too long.")
  .regex(/^[A-Za-z0-9._-]+$/, "Use letters, numbers, dots, dashes, or underscores.");

const priceSchema = z.coerce
  .number({ invalid_type_error: "Price must be a number." })
  .min(0, "Price cannot be negative.")
  .max(999999999, "Price is too large.");

const stockSchema = z.coerce
  .number({ invalid_type_error: "Stock must be a number." })
  .int("Stock must be a whole number.")
  .min(0, "Stock cannot be negative.")
  .max(999999999, "Stock is too large.");

export const companyCodeSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Company workspace is required.")
  .max(64, "Company workspace is too long.")
  .regex(/^[a-z0-9][a-z0-9-]*[a-z0-9]$/, "Use lowercase letters, numbers, and dashes.");

const userNameSchema = z.string().trim().min(2, "User name is required.").max(120);

export const signupSchema = z.object({
  companyName: z.string().trim().min(2).max(120),
  companyCode: companyCodeSchema,
  userName: userNameSchema,
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128)
});

export const joinCompanySchema = z.object({
  companyCode: companyCodeSchema,
  userName: userNameSchema,
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128)
});

export const loginSchema = z.object({
  companyCode: companyCodeSchema,
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1)
});

export const inventoryCreateSchema = z.object({
  inventoryId: inventoryIdSchema,
  name: z.string().trim().min(1, "Name is required.").max(160),
  description: z.string().trim().max(1000).optional().default(""),
  stockQuantity: stockSchema,
  price: priceSchema,
  discontinued: z.boolean().optional().default(false)
});

export const inventoryUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(160).optional(),
    description: z.string().trim().max(1000).optional(),
    stockQuantity: stockSchema.optional(),
    price: priceSchema.optional(),
    discontinued: z.boolean().optional()
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update."
  });

export function formatValidationError(error: z.ZodError) {
  return error.issues[0]?.message || "Please check the submitted details.";
}
