// Loads .env.local into Deno.env for scripts (never bundled into the app).
const text = await Deno.readTextFile(new URL('../.env.local', import.meta.url)).catch(() => '');
for (const line of text.split('\n')) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m && !Deno.env.get(m[1])) Deno.env.set(m[1], m[2].replace(/^["']|["']$/g, ''));
}
export function env(name: string): string {
  const v = Deno.env.get(name);
  if (!v) throw new Error(`Missing ${name} in .env.local`);
  return v;
}
