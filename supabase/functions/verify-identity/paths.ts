/** Both paths must be strings inside the caller's own folder. */
export function ownedPaths(userId: string, a: unknown, b: unknown): string[] | null {
  const ok = (p: unknown): p is string => typeof p === 'string' && p.startsWith(`${userId}/`) && !p.includes('..');
  return ok(a) && ok(b) ? [a, b] : null;
}

/** The subset of submitted paths that are safe to delete on the caller's behalf. */
export function deletablePaths(userId: string, ...ps: unknown[]): string[] {
  return ps.filter((p): p is string => typeof p === 'string' && p.startsWith(`${userId}/`) && !p.includes('..'));
}
