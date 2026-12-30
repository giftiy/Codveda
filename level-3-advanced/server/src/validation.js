import { z } from 'zod';
import { TASK_PRIORITIES, TASK_STATUSES } from './models.js';

const email = z.string().trim().toLowerCase().pipe(z.email('must be a valid email').max(254));

// bcrypt only reads the first 72 bytes, so longer passwords are rejected rather than cut silently.
const password = z
  .string()
  .min(8, 'must be at least 8 characters')
  .refine((value) => Buffer.byteLength(value) <= 72, 'must be at most 72 bytes');

const requiredText = (max) => z.string().trim().min(1, 'is required').max(max);

export const idSchema = z.coerce.number().int().min(1).max(2_147_483_647);
export const signupSchema = z.object({ name: requiredText(80), email, password });
export const loginSchema = z.object({ email, password: z.string().min(1, 'is required') });
export const profileSchema = z.object({ name: requiredText(80) });
export const passwordSchema = z.object({ currentPassword: z.string().min(1, 'is required'), newPassword: password });
export const roleSchema = z.object({ role: z.enum(['member', 'admin']) });
export const memberSchema = z.object({ email });
export const projectSchema = z.object({ name: requiredText(100), description: z.string().trim().max(500).optional() });
export const projectPatchSchema = projectSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'provide at least one field to update');
export const messageSchema = requiredText(1000);

export const taskSchema = z.object({
  title: requiredText(150),
  description: z.string().trim().max(2000).optional(),
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
  assigneeId: idSchema.nullable().optional(),
  dueDate: z.iso.date('must be a date').nullable().optional(),
});

export const taskPatchSchema = taskSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'provide at least one field to update');
