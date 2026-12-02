import { useEffect, useRef, useState } from 'react';
import { Loader2, MailCheck, ShieldCheck } from 'lucide-react';
import { supabase, appUrl } from '@/api/supabaseClient';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';

/**
 * Second step for the administrator: a verification link sent to the admin's email.
 * Opening the link (on any device or browser) unlocks admin access for this sign-in.
 */
export default function AdminTwoStep({ onVerified }) {
  const { user } = useAuth();
  const [state, setState] = useState('idle'); // idle | sending | sent
  const [error, setError] = useState('');
  const poll = useRef(null);

  // While waiting, check every few seconds whether the link has been opened.
  useEffect(() => {
    if (state !== 'sent') return undefined;
    poll.current = setInterval(async () => {
      const { data } = await supabase.rpc('is_admin');
      if (data === true) {
        clearInterval(poll.current);
        onVerified?.();
      }
    }, 4000);
    return () => clearInterval(poll.current);
  }, [state, onVerified]);

  const send = async () => {
    setError('');
    setState('sending');
    try {
      const { data: checkId, error: reqError } = await supabase.rpc('request_admin_check');
      if (reqError) throw reqError;
      const { error: mailError } = await supabase.auth.signInWithOtp({
        email: user?.email,
        options: { shouldCreateUser: false, emailRedirectTo: appUrl(`/admin/verify?check=${checkId}`) },
      });
      if (mailError) throw mailError;
      setState('sent');
    } catch (err) {
      setState('idle');
      setError(
        /rate|limit|too many/i.test(err?.message || '')
          ? 'Too many emails were sent in the last hour. Please wait a little and try again.'
          : err?.message || 'Could not send the email.',
      );
    }
  };

  return (
    <div className="mx-auto max-w-md py-12 text-center">
      <div className="mx-auto mb-5 grid h-12 w-12 place-items-center rounded-full border border-border bg-card">
        {state === 'sent' ? <MailCheck className="h-5 w-5 text-primary" /> : <ShieldCheck className="h-5 w-5 text-primary" />}
      </div>
      <h1 className="text-xl font-semibold">{state === 'sent' ? 'Check your email' : 'Confirm it’s you'}</h1>
      {state === 'sent' ? (
        <>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            We sent a verification link to <span className="font-medium text-foreground">{user?.email}</span>. Open the email and
            tap the link — this page unlocks by itself as soon as you do. Check Spam if it hasn’t arrived within a minute.
          </p>
          <div className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Waiting for you to open the link…
          </div>
          <button type="button" onClick={() => setState('idle')} className="mt-6 text-xs text-primary hover:underline">
            Didn’t get it? Send again
          </button>
        </>
      ) : (
        <>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Admin access needs a second step. We’ll email a verification link to{' '}
            <span className="font-medium text-foreground">{user?.email}</span>.
          </p>
          {error ? <div className="mt-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</div> : null}
          <Button className="mt-6 h-12 w-full" onClick={send} disabled={state === 'sending'}>
            {state === 'sending' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Email me a verification link
          </Button>
        </>
      )}
    </div>
  );
}
