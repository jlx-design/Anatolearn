import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://yturkmopcxrbnkzfmcfx.supabase.co';
// Publishable key: safe to ship in the browser (row-level security protects the data).
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_s3mnU_JufrM7kRseomGvKw_k2JFOn4n';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { flowType: 'implicit', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

// Absolute URL of a page inside the app (works under the GitHub Pages sub-path).
export const BASE_PATH = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
export const appHref = (path = '/') => `${BASE_PATH}${path.startsWith('/') ? path : `/${path}`}`;
export const appUrl = (path = '/') => `${window.location.origin}${appHref(path)}`;
