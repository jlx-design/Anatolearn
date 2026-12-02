import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { supabase } from '@/api/supabaseClient';
import { Button } from '@/components/ui/button';

// Landing page for the admin verification email link.
export default function AdminVerify() {
  const [params] = useSearchParams();
  const [state, setState] = useState('checking'); // checking | ok | failed

  useEffect(() => {
    let alive = true;
    const run = async () => {
      // The link signs this browser in first; give the session a moment to be stored.
      for (let i = 0; i < 10; i += 1) {
        const { data } = await supabase.auth.getSession();
        if (data?.session) break;
        await new Promise((r) => setTimeout(r, 500));
      }
      const check = params.get('check');
      const { data, error } = check ? await supabase.rpc('confirm_admin_check', { p_id: check }) : { data: false };
      const { data: admin } = await supabase.rpc('is_admin');
      if (alive) setState(!error && (data === true || admin === true) ? 'ok' : 'failed');
    };
    run();
    return () => {
      alive = false;
    };
  }, [params]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-sm text-center">
        {state === 'checking' ? <Loader2 className="mx-auto h-8 w-8 animate-spin text-muted-foreground" /> : null}
        {state === 'ok' ? <CheckCircle2 className="mx-auto h-10 w-10 text-primary" /> : null}
        {state === 'failed' ? <XCircle className="mx-auto h-10 w-10 text-destructive" /> : null}
        <h1 className="mt-4 text-xl font-semibold">
          {state === 'checking' ? 'Verifying…' : state === 'ok' ? 'Verified — it’s you' : 'This link has expired'}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {state === 'ok'
            ? 'Admin access is unlocked. If you started on another screen or the home-screen app, go back to it — it unlocks by itself.'
            : state === 'failed'
              ? 'Links work once and for 30 minutes. Open the admin dashboard and send a new one.'
              : 'One moment.'}
        </p>
        {state !== 'checking' ? (
          <Button asChild className="mt-6">
            <Link to="/admin">Open the admin dashboard</Link>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
