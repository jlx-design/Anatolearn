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
        // Assurance level of this session: 'aal2' only after the second step (authenticator code).
        let aal = 'aal1';
        try {
          const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
          aal = JSON.parse(atob(part + '='.repeat((4 - (part.length % 4)) % 4))).aal || 'aal1';
        } catch { /* keep aal1 */ }
        const role = record.role || 'user';
        cachedUser = {
          ...record,
          id: data.user.id,
          email: data.user.email,
          full_name: record.full_name || data.user.user_metadata?.full_name || '',
          aal,
          // Admin rights only count once the second step is done on this sign-in.
          role: role === 'admin' && aal !== 'aal2' ? 'user' : role,
          admin_mfa_pending: role === 'admin' && aal !== 'aal2',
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
