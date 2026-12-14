import { createClient, type SupabaseClient, type User } from 'npm:@supabase/supabase-js@2.49.4';

const DEFAULT_ORIGINS = [
  'https://ovacare-ai-bd.vercel.app',
  'http://localhost:5173',
  'http://localhost:4173',
  'http://localhost:8080',
  'http://127.0.0.1:8080',
  'capacitor://localhost',
  'https://localhost',
  'http://localhost',
];

function allowedOrigins(): string[] {
  const extra = (Deno.env.get('ALLOWED_ORIGINS') || '').split(',').map((s) => s.trim()).filter(Boolean);
  return [...DEFAULT_ORIGINS, ...extra];
}

export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') || '';
  const list = allowedOrigins();
  const ok = list.includes(origin) || /^https:\/\/ovacare-ai-bd(?:-[a-z0-9]+)?(?:-git-[a-z0-9-]+)?-suraiyajannatmim\.vercel\.app$|^https:\/\/ovacare-ai-bd\.vercel\.app$/.test(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : list[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

export function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export function fail(req: Request, status: number, code: string, message?: string, extra?: Record<string, unknown>) {
  return json(req, { error: { code, message: message || code, ...(extra || {}) } }, status);
}

function firstKey(envName: string, legacy: string): string {
  const raw = Deno.env.get(envName);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed === 'string') return parsed;
      if (parsed && typeof parsed === 'object') {
        const v = (parsed as Record<string, string>).default ?? Object.values(parsed)[0];
        if (typeof v === 'string' && v) return v;
      }
    } catch {
      if (raw.startsWith('sb_')) return raw;
    }
  }
  const l = Deno.env.get(legacy);
  if (!l) throw new Error(`missing ${envName}/${legacy}`);
  return l;
}

let _admin: SupabaseClient | null = null;
export function admin(): SupabaseClient {
  if (_admin) return _admin;
  _admin = createClient(Deno.env.get('SUPABASE_URL')!, firstKey('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return _admin;
}

export async function requireUser(req: Request): Promise<{ user: User; token: string } | Response> {
  const auth = req.headers.get('authorization') || '';
  const token = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  if (!token || token.startsWith('sb_')) return fail(req, 401, 'not_authenticated', 'Please sign in again.');
  const { data, error } = await admin().auth.getUser(token);
  if (error || !data?.user) return fail(req, 401, 'not_authenticated', 'Your session has expired. Please sign in again.');
  return { user: data.user, token };
}

export async function readJson(req: Request, maxBytes: number): Promise<any> {
  const len = Number(req.headers.get('content-length') || '0');
  if (len > maxBytes) throw new HttpError(413, 'payload_too_large', 'The request is too large.');
  const text = await req.text();
  if (text.length > maxBytes) throw new HttpError(413, 'payload_too_large', 'The request is too large.');
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new HttpError(400, 'invalid_json', 'Malformed request.');
  }
}

export class HttpError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function quota(userId: string, kind: string, plan: string): Promise<boolean> {
  const limits: Record<string, [number, number]> = {
    extract: [Number(Deno.env.get('QUOTA_EXTRACT_FREE') || 8), Number(Deno.env.get('QUOTA_EXTRACT_PREMIUM') || 40)],
    explain: [20, 80],
    chat: [Number(Deno.env.get('QUOTA_CHAT_FREE') || 40), Number(Deno.env.get('QUOTA_CHAT_PREMIUM') || 200)],
    probe: [10, 10],
  };
  const state=kind==='chat'?await billingState(userId):null;
  const [free, premium] = state?[state.usage.free_chat_limit,state.usage.plus_chat_limit]:limits[kind] || [10, 50];
  const { data, error } = await admin().rpc('consume_ai_quota', { p_user: userId, p_kind: kind, p_limit: (state?state.plan==='plus':plan === 'premium') ? premium : free });
  if (error) {
    console.error('quota_error', error.code);
    return false;
  }
  return data === true;
}

export async function billingState(userId:string):Promise<any>{
 const {data,error}=await admin().rpc('billing_state',{p_user:userId});if(error||!data)throw new Error('Subscription status unavailable');return data;
}
export async function userPlan(userId: string): Promise<string> {
 return (await billingState(userId)).plan==='plus'?'premium':'free';
}

export async function hasConsent(userId: string, type: string): Promise<boolean> {
  const { data, error } = await admin().rpc('has_consent', { p_user: userId, p_type: type });
  return !error && data === true;
}

export async function audit(userId: string | null, type: string, detail: Record<string, unknown> = {}) {
  await admin().rpc('audit_event', { p_user: userId, p_type: type, p_detail: detail });
}
