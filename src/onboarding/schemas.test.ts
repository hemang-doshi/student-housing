import { basicsSchema, budgetSchema, locationSchema, lookingForSchema, moveInSchema, universitySchema } from './schemas';

const isoYearsAgo = (years: number, extraDays = 0) => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  d.setDate(d.getDate() + extraDays);
  return d.toISOString().slice(0, 10);
};

describe('onboarding schemas', () => {
  it('basics: 18+ only', () => {
    expect(basicsSchema.safeParse({ firstName: 'Asha', dob: isoYearsAgo(17), gender: 'female' }).success).toBe(false);
    expect(basicsSchema.safeParse({ firstName: 'Asha', dob: isoYearsAgo(18, 1), gender: 'female' }).success).toBe(false);
    expect(basicsSchema.safeParse({ firstName: 'Asha', dob: isoYearsAgo(18), gender: 'female' }).success).toBe(true);
    expect(basicsSchema.safeParse({ firstName: ' ', dob: isoYearsAgo(20), gender: 'female' }).success).toBe(false);
  });
  it('budget: min ≤ max, equal allowed', () => {
    expect(budgetSchema.safeParse({ min: 20000, max: 15000 }).success).toBe(false);
    expect(budgetSchema.safeParse({ min: 15000, max: 15000 }).success).toBe(true);
  });
  it('looking for: at least one', () => {
    expect(lookingForSchema.safeParse({ lookingFor: [] }).success).toBe(false);
    expect(lookingForSchema.safeParse({ lookingFor: ['flatmates'] }).success).toBe(true);
  });
  it('location: at least one area', () => {
    expect(locationSchema.safeParse({ areas: [], nearUniversity: false }).success).toBe(false);
    expect(locationSchema.safeParse({ areas: ['koramangala'], nearUniversity: true }).success).toBe(true);
  });
  it('university and move-in', () => {
    expect(universitySchema.safeParse({ universityId: 'christ', course: 'BCom', studyYear: 2, graduationYear: 2028 }).success).toBe(true);
    expect(universitySchema.safeParse({ universityId: '', course: 'BCom', studyYear: 2, graduationYear: 2028 }).success).toBe(false);
    expect(moveInSchema.safeParse({ moveIn: '2026-07-01', durationMonths: null }).success).toBe(true);
    expect(moveInSchema.safeParse({ moveIn: 'July', durationMonths: 12 }).success).toBe(false);
  });
});
