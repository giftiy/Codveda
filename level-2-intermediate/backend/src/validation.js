import { z } from 'zod';

const email = z.string().trim().toLowerCase().pipe(z.email('must be a valid email').max(254));

// bcrypt only reads the first 72 bytes, so longer passwords are rejected rather than cut silently.
const password = z
  .string()
  .min(8, 'must be at least 8 characters')
  .refine((value) => Buffer.byteLength(value) <= 72, 'must be at most 72 bytes');

export const signupSchema = z.object({ name: z.string().trim().min(1, 'is required').max(80), email, password });
export const loginSchema = z.object({ email, password: z.string().min(1, 'is required') });
export const roleSchema = z.object({ role: z.enum(['user', 'admin']) });

export const productSchema = z.object({
  name: z.string().trim().min(1, 'is required').max(100),
  description: z.string().trim().max(500).optional(),
  category: z.string().trim().min(1, 'is required').max(50),
  price: z.number().min(0).max(99_999_999.99),
  stock: z.int().min(0).max(1_000_000).optional(),
});

export const productPatchSchema = productSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'provide at least one field to update');

export const productQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(50).optional(),
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const idSchema = z.coerce.number().int().min(1).max(2_147_483_647);
