// Drop-in replacement for the Base44 SDK client, backed by Supabase.
// Pages keep calling base44.entities / base44.functions / base44.auth / base44.integrations
// exactly as before; this file translates those calls to Supabase.
import { supabase, appHref, appUrl, SUPABASE_URL, SUPABASE_KEY } from './supabaseClient';
import { createEntities, flatten } from './entities';

const FUNCTION_GROUP = {
  askTutor: 'ai',
  analyzeAnatomyImage: 'ai',
  classifyAnatomyImage: 'ai',
  identifyStructureAtPoint: 'ai',
  importAnatomyImages: 'ai',
  searchAnatomyImages: 'ai',
};

const httpError = (message, status, data) => {
  const error = new Error(message || 'Request failed');
  error.status = status;
  error.data = data;
  error.response = { status, data };
  return error;
};

async function invoke(name, body = {}) {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData?.session?.access_token;
  const group = FUNCTION_GROUP[name] || 'api';
  const res = await fetch(`${SUPABASE_URL}/functions/v1/${group}/${name}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_KEY,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body ?? {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw httpError(data?.error || `Request failed (${res.status})`, res.status, data);
  return { data, status: res.status };
}

async function currentUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) throw httpError('Authentication required', 401);
  const authUser = data.user;
  const { data: row } = await supabase
    .from('records').select('*').eq('entity', 'User').eq('id', authUser.id).maybeSingle();
  const record = flatten(row) || {};
  return {
    ...record,
    id: authUser.id,
    email: authUser.email,
    full_name: record.full_name || authUser.user_metadata?.full_name || authUser.user_metadata?.name || '',
    role: record.role || 'user',
  };
}

const toAppPath = (target) => {
  if (!target) return '/';
  try {
    const url = new URL(target, window.location.origin);
    if (url.origin !== window.location.origin) return '/';
    const base = appHref('/').replace(/\/$/, '');
    const path = url.pathname.startsWith(base) ? url.pathname.slice(base.length) || '/' : url.pathname;
    return path + url.search;
  } catch {
    return '/';
  }
};

const auth = {
  me: currentUser,
  async isAuthenticated() {
    const { data } = await supabase.auth.getSession();
    return Boolean(data?.session);
  },
  async updateMe(patch) {
    const user = await currentUser();
    const { full_name } = patch || {};
    if (full_name !== undefined) await supabase.auth.updateUser({ data: { full_name } });
    return { ...user, ...patch };
  },
  async loginViaEmailPassword(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw httpError(error.message, error.status || 400);
    return { access_token: data.session?.access_token, user: data.user };
  },
  async loginWithProvider(provider, returnTo = '/') {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: appUrl(toAppPath(returnTo)) },
    });
    if (error) throw httpError(error.message, 400);
  },
  async register({ email, password, full_name }) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: appUrl('/'), data: full_name ? { full_name } : undefined },
    });
    if (error) throw httpError(error.message, error.status || 400);
    // When e-mail confirmation is switched off, Supabase signs the user in straight away.
    return { needs_verification: !data.session, access_token: data.session?.access_token };
  },
  async verifyOtp({ email, otpCode }) {
    const { data, error } = await supabase.auth.verifyOtp({ email, token: otpCode, type: 'signup' });
    if (error) throw httpError(error.message, 400);
    return { access_token: data.session?.access_token };
  },
  async resendOtp(email) {
    const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: appUrl('/') } });
    if (error) throw httpError(error.message, 400);
  },
  async resetPasswordRequest(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: appUrl('/reset-password') });
    if (error) throw httpError(error.message, 400);
  },
  async resetPassword({ newPassword }) {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw httpError(error.message, 400);
  },
  setToken() {},
  async logout(redirectTo) {
    await supabase.auth.signOut();
    if (redirectTo) window.location.href = appHref('/welcome');
  },
  redirectToLogin(returnTo) {
    const back = toAppPath(returnTo || window.location.href);
    window.location.href = appHref(`/login${back && back !== '/' ? `?returnTo=${encodeURIComponent(back)}` : ''}`);
  },
};

const randomName = (file) => {
  const ext = (file?.name || '').split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
  return `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`;
};

const Core = {
  async UploadFile({ file }) {
    return Core.UploadPublicFile({ file });
  },
  async UploadPublicFile({ file }) {
    const path = randomName(file);
    const { error } = await supabase.storage.from('public').upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw httpError(error.message, 400);
    const { data } = supabase.storage.from('public').getPublicUrl(path);
    return { file_url: data.publicUrl };
  },
  async UploadPrivateFile({ file }) {
    const path = randomName(file);
    const { error } = await supabase.storage.from('private').upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw httpError(error.message, 400);
    return { file_uri: `private/${path}` };
  },
  async CreateFileSignedUrl({ file_uri, expires_in = 600 }) {
    if (/^https?:\/\//i.test(file_uri || '')) return { signed_url: file_uri };
    const path = String(file_uri || '').replace(/^private\//, '');
    const { data, error } = await supabase.storage.from('private').createSignedUrl(path, expires_in);
    if (error) throw httpError(error.message, 400);
    return { signed_url: data.signedUrl };
  },
  async InvokeLLM() {
    throw httpError('AI calls run on the server', 400);
  },
};

// The specimen library is larger than the 60/100-item pages several screens were written
// for. Any list request for these entities that asks for 60 or more records is lifted to
// LIST_CEILING, so admin tools and pickers always see the full collection.
const LIST_CEILING = 2000;
const UNCAPPED = new Set(['AnatomicalImage', 'LectureNote', 'PracticalExam', 'Attempt']);
const rawEntities = createEntities(supabase);
const liftLimit = (options) =>
  options && typeof options === 'object' && Number(options.limit) >= 60 ? { ...options, limit: LIST_CEILING } : options;
const entities = new Proxy({}, {
  get(_, name) {
    const handler = rawEntities[name];
    if (!UNCAPPED.has(name)) return handler;
    return { ...handler, filter: (query, options, ...rest) => handler.filter(query, liftLimit(options), ...rest) };
  },
});

export const base44 = {
  entities,
  functions: { invoke },
  auth,
  integrations: { Core },
  app: { getPublicSettings: async () => ({ public_settings: {} }) },
  analytics: { track: () => {} },
};

export default base44;
