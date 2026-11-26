import { supabase } from './supabase';

/** Public URL for an avatar path; full URLs (demo avatars) pass through. */
export function avatarUrl(pathOrUrl?: string | null): string | undefined {
  if (!pathOrUrl) return undefined;
  if (/^https?:\/\//.test(pathOrUrl)) return pathOrUrl;
  return supabase.storage.from('avatars').getPublicUrl(pathOrUrl).data.publicUrl;
}

export async function uploadFile(bucket: string, path: string, localUri: string, contentType = 'image/jpeg') {
  const body = await (await fetch(localUri)).arrayBuffer();
  const { error } = await supabase.storage.from(bucket).upload(path, body, { contentType, upsert: false });
  if (error) throw error;
  return path;
}
