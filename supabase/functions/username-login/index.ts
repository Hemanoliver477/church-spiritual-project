import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function respond(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return respond({ error: 'Method not allowed' }, 405)

  const payload = await request.json().catch(() => null)
  if (!payload || typeof payload !== 'object') return respond({ error: 'Invalid request' }, 400)

  const { username, password } = payload as { username?: unknown; password?: unknown }
  if (
    typeof username !== 'string'
    || !/^[a-z0-9][a-z0-9._-]{2,29}$/i.test(username.trim())
    || typeof password !== 'string'
    || password.length === 0
    || password.length > 256
  ) {
    return respond({ error: 'Invalid username or password' }, 401)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  if (!supabaseUrl || !serviceRoleKey || !anonKey) {
    return respond({ error: 'Sign-in is temporarily unavailable' }, 500)
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const normalizedUsername = username.trim().toLowerCase()
  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('id')
    .eq('username', normalizedUsername)
    .maybeSingle()
  if (profileError) return respond({ error: 'Sign-in is temporarily unavailable' }, 500)

  if (!profile) {
    return respond({ error: 'Invalid username or password' }, 401)
  }

  const { data: account, error: accountError } = await admin.auth.admin.getUserById(profile.id)
  if (accountError || !account.user.email) {
    return respond({ error: 'Sign-in is temporarily unavailable' }, 500)
  }

  const { data, error } = await authClient.auth.signInWithPassword({
    email: account.user.email,
    password,
  })
  if (error || !data.session) {
    return respond({ error: 'Invalid username or password' }, 401)
  }

  return respond({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  }, 200)
})
