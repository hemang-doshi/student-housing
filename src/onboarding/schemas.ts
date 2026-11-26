import { z } from 'zod';

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function isAdult(dob: string, today = new Date()): boolean {
  if (!ISO.test(dob)) return false;
  const [y, m, d] = dob.split('-').map(Number);
  const cutoff = new Date(Date.UTC(today.getUTCFullYear() - 18, today.getUTCMonth(), today.getUTCDate()));
  return Date.UTC(y, m - 1, d) <= cutoff.getTime();
}

export const lookingForSchema = z.object({
  lookingFor: z.array(z.enum(['room', 'apartment', 'flatmates'])).min(1, 'Pick at least one'),
});

export const basicsSchema = z.object({
  firstName: z.string().trim().min(1, 'Enter your first name').max(40),
  dob: z.string().regex(ISO, 'Pick your date of birth').refine((v) => isAdult(v), 'You need to be 18 or older to use Homie'),
  gender: z.enum(['male', 'female', 'non_binary', 'prefer_not']),
});

export const universitySchema = z.object({
  universityId: z.string().min(1, 'Pick your university'),
  course: z.string().trim().min(1, 'Enter your course').max(80),
  studyYear: z.number().int().min(1).max(8),
  graduationYear: z.number().int().min(2024).max(2040),
});

export const locationSchema = z.object({
  areas: z.array(z.string()).min(1, 'Pick at least one area'),
  nearUniversity: z.boolean(),
});

export const budgetSchema = z.object({ min: z.number().int().min(0), max: z.number().int().min(0) })
  .refine((b) => b.min <= b.max, 'Minimum must not be above maximum');

export const moveInSchema = z.object({
  moveIn: z.string().regex(ISO, 'Pick a move-in date'),
  durationMonths: z.union([z.literal(3), z.literal(6), z.literal(9), z.literal(12), z.null()]),
});

export const accommodationSchema = z.object({
  accommodationTypes: z.array(z.string()).min(1, 'Pick at least one'),
});
