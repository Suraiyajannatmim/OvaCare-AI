import { admin, corsHeaders, fail, json, readJson, requireUser } from '../lib/http.ts';

async function listAll(prefix: string): Promise<string[]> {
  const db = admin();
  const out: string[] = [];
  const queue = [prefix];
  while (queue.length && out.length < 5000) {
    const dir = queue.shift()!;
    for (let offset = 0; ; offset += 100) {
      const { data, error } = await db.storage.from('reports').list(dir, { limit: 100, offset });
      if (error || !data?.length) break;
      for (const item of data) {
        const path = `${dir}/${item.name}`;
        if (item.id) out.push(path); else queue.push(path);
      }
      if (data.length < 100) break;
    }
  }
  return out;
}

export async function handle(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) });
  if (req.method !== 'POST') return fail(req, 405, 'method_not_allowed');
  const auth = await requireUser(req);
  if (auth instanceof Response) return auth;
  const body = await readJson(req, 1000).catch(() => ({}));
  if (body?.confirm !== 'DELETE') return fail(req, 400, 'confirmation_required', 'Type DELETE to confirm.');
  const db = admin();
  const uid = auth.user.id;
  try {
    const files = await listAll(uid);
    for (let i = 0; i < files.length; i += 100) {
      const { error } = await db.storage.from('reports').remove(files.slice(i, i + 100));
      if (error) return fail(req, 500, 'storage_delete_failed', 'Could not delete your stored files. Nothing else was deleted; please try again.');
    }
    const { error } = await db.auth.admin.deleteUser(uid);
    if (error) return fail(req, 500, 'account_delete_failed', 'Your files were deleted but the account could not be removed. Please try again.');
    await db.from('audit_events').insert({ user_id: null, event_type: 'account_deleted', detail: { files: files.length } });
    return json(req, { deleted: true, files_removed: files.length });
  } catch (e) {
    console.error('account-delete', String(e).slice(0, 160));
    return fail(req, 500, 'internal_error', 'Account deletion failed. Please try again.');
  }
}
