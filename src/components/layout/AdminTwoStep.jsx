import { useEffect, useState } from 'react';
import { Copy, Loader2, ShieldCheck } from 'lucide-react';
import { supabase } from '@/api/supabaseClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/**
 * Second sign-in step for the administrator, using an authenticator app
 * (Google Authenticator, Microsoft Authenticator, Authy…). The first time, it shows a QR code
 * to link the app; after that it asks for the 6-digit code once per new sign-in or device.
 */
export default function AdminTwoStep({ onVerified }) {
  const [phase, setPhase] = useState('loading'); // loading | enroll | verify
  const [factorId, setFactorId] = useState('');
  const [qr, setQr] = useState('');
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data, error: listError } = await supabase.auth.mfa.listFactors();
        if (listError) throw listError;
        const all = data?.all || [];
        const verified = all.find((f) => f.factor_type === 'totp' && f.status === 'verified');
        if (verified) {
          if (alive) {
            setFactorId(verified.id);
            setPhase('verify');
          }
          return;
        }
        // Clear any half-finished setup, then start a fresh one.
        await Promise.all(
          all.filter((f) => f.status !== 'verified').map((f) => supabase.auth.mfa.unenroll({ factorId: f.id })),
        );
        const { data: enrolled, error: enrollError } = await supabase.auth.mfa.enroll({
          factorType: 'totp',
          friendlyName: `Anatolearn admin ${new Date().toISOString().slice(0, 10)}`,
          issuer: 'JLn Anatolearn',
        });
        if (enrollError) throw enrollError;
        if (alive) {
          setFactorId(enrolled.id);
          setQr(enrolled.totp.qr_code);
          setSecret(enrolled.totp.secret);
          setPhase('enroll');
        }
      } catch (err) {
        if (alive) {
          setError(err?.message || 'Two-step verification is not available right now.');
          setPhase('verify');
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    const clean = code.replace(/\D/g, '');
    if (clean.length !== 6) {
      setError('Enter the 6-digit code from your authenticator app.');
      return;
    }
    setBusy(true);
    setError('');
    const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: clean });
    setBusy(false);
    if (verifyError) {
      setError('That code did not match. Codes change every 30 seconds — try the current one.');
      setCode('');
      return;
    }
    onVerified?.();
  };

  const copySecret = async () => {
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  if (phase === 'loading') {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md py-10">
      <div className="mx-auto mb-5 grid h-12 w-12 place-items-center rounded-full border border-border bg-card">
        <ShieldCheck className="h-5 w-5 text-primary" />
      </div>
      <h1 className="text-center text-xl font-semibold">
        {phase === 'enroll' ? 'Set up two-step verification' : 'Confirm it’s you'}
      </h1>
      <p className="mt-2 text-center text-sm leading-relaxed text-muted-foreground">
        {phase === 'enroll'
          ? 'Admin access is protected by a code from an authenticator app on your phone. You only set this up once.'
          : 'Open your authenticator app and enter the 6-digit code for JLn Anatolearn.'}
      </p>

      {phase === 'enroll' ? (
        <ol className="mt-6 space-y-4 text-sm">
          <li>
            <p className="font-medium">1. Install an authenticator app</p>
            <p className="text-muted-foreground">Google Authenticator or Microsoft Authenticator (free, App Store / Play Store).</p>
          </li>
          <li>
            <p className="font-medium">2. Add JLn Anatolearn to it</p>
            <p className="text-muted-foreground">
              In the app tap <span className="font-medium text-foreground">+</span>, then scan this code from another screen — or, on
              this phone, choose “Enter a setup key” and paste the key below.
            </p>
            {qr ? <img src={qr} alt="QR code for your authenticator app" className="mx-auto mt-3 h-44 w-44 rounded-lg bg-white p-2" /> : null}
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-border bg-card p-2.5">
              <code className="min-w-0 flex-1 break-all text-[13px]">{secret}</code>
              <Button type="button" size="sm" variant="outline" onClick={copySecret} className="shrink-0 gap-1.5">
                <Copy className="h-3.5 w-3.5" /> {copied ? 'Copied' : 'Copy key'}
              </Button>
            </div>
          </li>
          <li>
            <p className="font-medium">3. Enter the 6-digit code it shows</p>
          </li>
        </ol>
      ) : null}

      <form onSubmit={submit} className="mt-5 space-y-3">
        {error ? <div className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</div> : null}
        <Input
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="123456"
          className="h-14 text-center text-2xl tracking-[0.5em]"
          aria-label="6-digit code"
        />
        <Button type="submit" className="h-12 w-full" disabled={busy || !factorId}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {phase === 'enroll' ? 'Turn on and continue' : 'Verify'}
        </Button>
      </form>
    </div>
  );
}
