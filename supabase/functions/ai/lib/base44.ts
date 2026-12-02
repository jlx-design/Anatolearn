// Server-side stand-in for `createClientFromRequest` from the Base44 SDK, backed by Supabase.
// `entities` act as the signed-in user (row-level security applies);
// `asServiceRole` bypasses RLS, exactly as on Base44.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { createEntities, flatten } from './entities.js';
import { invokeLLM } from './llm.ts';

const URL = Deno.env.get('SUPABASE_URL')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(URL, SERVICE, opts);
const serviceEntities = createEntities(admin);

const unauthorized = () => Object.assign(new Error('Unauthorized'), { status: 401 });

export function createClientFromRequest(req: Request) {
  const header = req.headers.get('Authorization') || '';
  const token = header.replace(/^Bearer\s+/i, '');
  const userClient = createClient(URL, ANON, {
    ...opts,
    global: { headers: token && token !== ANON ? { Authorization: `Bearer ${token}` } : {} },
  });
  let cachedUser: any;

  return {
    auth: {
      async me() {
        if (cachedUser) return cachedUser;
        if (!token || token === ANON) throw unauthorized();
        const { data, error } = await admin.auth.getUser(token);
        if (error || !data?.user) throw unauthorized();
        const { data: row } = await admin
          .from('records').select('*').eq('entity', 'User').eq('id', data.user.id).maybeSingle();
        const record = flatten(row) || {};
        // Admin rights are decided by the database (public.is_admin): the admin identity AND a
        // second step on this sign-in (opened from the email link, or confirmed by email).
        const { data: verifiedAdmin } = await userClient.rpc('is_admin');
        const role = record.role || 'user';
        const adminIdentity = role === 'admin' || ['jnyaope@gmail.com', 'jnyoape@gmail.com'].includes(String(data.user.email || '').toLowerCase());
        cachedUser = {
          ...record,
          id: data.user.id,
          email: data.user.email,
          full_name: record.full_name || data.user.user_metadata?.full_name || '',
          aal: verifiedAdmin === true ? 'aal2' : 'aal1',
          role: verifiedAdmin === true ? 'admin' : role === 'admin' ? 'user' : role,
          admin_mfa_pending: adminIdentity && verifiedAdmin !== true,
        };
        return cachedUser;
      },
    },
    entities: createEntities(userClient),
    asServiceRole: {
      entities: serviceEntities,
      integrations: { Core: { InvokeLLM: invokeLLM } },
    },
    integrations: { Core: { InvokeLLM: invokeLLM } },
  };
}
