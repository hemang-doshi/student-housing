import { assertEquals } from 'jsr:@std/assert@1';
import { deletablePaths, ownedPaths } from './paths.ts';

Deno.test('ownedPaths requires both paths in the caller folder', () => {
  assertEquals(ownedPaths('u1', 'u1/a.jpg', 'u1/b.jpg'), ['u1/a.jpg', 'u1/b.jpg']);
  assertEquals(ownedPaths('u1', 'u1/a.jpg', 'u2/b.jpg'), null);
  assertEquals(ownedPaths('u1', 'u1/../u2/a.jpg', 'u1/b.jpg'), null);
  assertEquals(ownedPaths('u1', 'u1/a.jpg', undefined), null);
});

Deno.test('a rejected request still yields the caller-owned path for cleanup', () => {
  assertEquals(deletablePaths('u1', 'u1/a.jpg', 'u2/b.jpg', 42), ['u1/a.jpg']);
});
