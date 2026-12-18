import { createClient } from 'npm:@supabase/supabase-js@2';

const allowedOrigins = new Set([
  'https://deena88776655-beep.github.io',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]);

Deno.serve(async (request: Request) => {
  const origin = request.headers.get('origin') ?? '';
  const corsHeaders = {
    'Access-Control-Allow-Origin': allowedOrigins.has(origin) ? origin : 'null',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405, headers: corsHeaders });

  const authorization = request.headers.get('authorization') ?? '';
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  const projectUrl = Deno.env.get('SUPABASE_URL');
  const secretKey = Deno.env.get('SUPABASE_SECRET_KEY') ?? (() => {
    try { return (JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>).default; } catch { return undefined; }
  })();
  if (!token || !projectUrl || !secretKey?.startsWith('sb_secret_')) {
    return Response.json({ error: 'Account deletion is not configured' }, { status: 503, headers: corsHeaders });
  }

  try {
    // Resolve the user from the verified bearer token. The client never supplies a user ID.
    const admin = createClient(projectUrl, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: userError } = await admin.auth.getUser(token);
    if (userError || !user) return Response.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });

    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
    if (deleteError) return Response.json({ error: 'Could not delete account' }, { status: 500, headers: corsHeaders });
    return Response.json({ deleted: true }, { status: 200, headers: corsHeaders });
  } catch {
    return Response.json({ error: 'Could not delete account' }, { status: 500, headers: corsHeaders });
  }
});
