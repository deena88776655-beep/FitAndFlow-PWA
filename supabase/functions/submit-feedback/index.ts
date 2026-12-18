import { createClient } from 'npm:@supabase/supabase-js@2';

const projectUrl = Deno.env.get('SUPABASE_URL');
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const rateLimitSalt = Deno.env.get('FEEDBACK_RATE_LIMIT_SALT');
const allowedOrigins = new Set([
  'https://deena88776655-beep.github.io',
  'http://localhost:5173',
]);

const supabase = projectUrl && serviceRoleKey
  ? createClient(projectUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;

const encoder = new TextEncoder();
const emailPattern = /[\w.%+-]+@[\w.-]+\.[a-z]{2,}/i;

function corsHeaders(origin: string | null) {
  const headers = new Headers({
    'Vary': 'Origin',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Content-Type': 'application/json; charset=utf-8',
  });
  if (origin && allowedOrigins.has(origin)) headers.set('Access-Control-Allow-Origin', origin);
  return headers;
}

function reply(origin: string | null, result: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(result), { status, headers: corsHeaders(origin) });
}

async function hashIp(ip: string) {
  if (!rateLimitSalt || rateLimitSalt.length < 32) throw new Error('Rate-limit secret is not configured');
  const key = await crypto.subtle.importKey(
    'raw', encoder.encode(rateLimitSalt), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  const digest = await crypto.subtle.sign('HMAC', key, encoder.encode(`fitflow-feedback-ip:v1:${ip}`));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (request) => {
  const origin = request.headers.get('origin');
  if (origin && !allowedOrigins.has(origin)) return reply(origin, { ok: false, code: 'origin_not_allowed' }, 403);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(origin) });
  if (request.method !== 'POST') return reply(origin, { ok: false, code: 'method_not_allowed' }, 405);
  if (!supabase || !rateLimitSalt) return reply(origin, { ok: false, code: 'unavailable' }, 503);

  // Supabase's managed gateway sets cf-connecting-ip. Do not fall back to
  // x-forwarded-for or x-real-ip, which are not the documented trusted source.
  // Keep this raw value transient; only its keyed digest is sent to Postgres.
  const clientIp = request.headers.get('cf-connecting-ip')?.trim();
  if (!clientIp || clientIp.length > 128 || /[,\s]/.test(clientIp)) {
    return reply(origin, { ok: false, code: 'unavailable' }, 503);
  }

  let ipHash: string;
  try {
    ipHash = await hashIp(clientIp);
  } catch {
    return reply(origin, { ok: false, code: 'unavailable' }, 503);
  }

  // This is a separate HTTPS/PostgREST request from payload parsing and
  // storage, so its transaction commits even when later input is invalid or a
  // caller asks the Edge Function request itself to roll back.
  const { data: reservation, error: reserveError } = await supabase
    .rpc('reserve_feedback_submission', { p_ip_hash: ipHash });
  if (reserveError || !reservation) return reply(origin, { ok: false, code: 'unavailable' }, 503);
  if (reservation.allowed !== true) return reply(origin, { ok: false, code: 'rate_limited' });

  let body: Record<string, unknown>;
  try {
    const rawBody = await request.text();
    if (rawBody.length > 10_000) return reply(origin, { ok: false, code: 'invalid_payload' });
    const parsed = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Invalid payload');
    body = parsed as Record<string, unknown>;
  } catch {
    return reply(origin, { ok: false, code: 'invalid_payload' });
  }

  // A hidden honeypot consumes quota but is not stored; the generic success
  // response gives simple form bots no useful signal.
  if (typeof body.website === 'string' && body.website.trim()) {
    return reply(origin, { ok: true, code: 'submitted' });
  }

  const kind = body.kind;
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  const shareDisplayName = body.shareDisplayName === true;
  const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : null;

  if (!['suggestion', 'feature_request', 'bug_report'].includes(String(kind))) {
    return reply(origin, { ok: false, code: 'invalid_kind' });
  }
  if (message.length < 10 || message.length > 1500) return reply(origin, { ok: false, code: 'invalid_message' });
  if (emailPattern.test(message)) return reply(origin, { ok: false, code: 'email_not_allowed' });
  if (shareDisplayName && (!displayName || displayName.length > 40 || emailPattern.test(displayName))) {
    return reply(origin, { ok: false, code: 'invalid_display_name' });
  }

  const { data, error } = await supabase.rpc('store_feedback', {
    p_kind: kind,
    p_message: message,
    p_share_display_name: shareDisplayName,
    p_display_name: shareDisplayName ? displayName : null,
  });
  if (error || !data) return reply(origin, { ok: false, code: 'unavailable' }, 503);
  return reply(origin, data);
});
