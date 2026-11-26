type Deps = {
  upload(bucket: string, path: string, localUri: string): Promise<string>;
  remove(paths: string[]): Promise<void>;
  verify(idPath: string, selfiePath: string): Promise<{ status: 'passed' | 'failed' | 'manual_review' }>;
};

/**
 * Uploads the ID + selfie and runs the check. The function deletes both on its side;
 * if anything fails before or during the call, whatever was uploaded is removed here.
 */
export async function submitIdentity(userId: string, idUri: string, selfieUri: string, d: Deps, stamp = Date.now()) {
  const uploaded: string[] = [];
  try {
    uploaded.push(await d.upload('id-checks', `${userId}/${stamp}-id.jpg`, idUri));
    uploaded.push(await d.upload('id-checks', `${userId}/${stamp}-selfie.jpg`, selfieUri));
    return await d.verify(uploaded[0], uploaded[1]);
  } catch (e) {
    if (uploaded.length) await d.remove(uploaded).catch(() => {});
    throw e;
  }
}
