import { useState } from "react";
import { Loader2, Mail, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase, appUrl } from "@/api/supabaseClient";

const isGmail = (value) => /^[^\s@]+@(gmail|googlemail)\.com$/i.test(value.trim());

// Passwordless sign-in: the student types their Gmail address and taps the link we email them.
// New addresses get an account automatically on first sign-in.
export default function GmailLinkSignIn({ returnTo = "/" }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState("idle"); // idle | sending | sent
  const [error, setError] = useState("");

  const send = async (event) => {
    event.preventDefault();
    setError("");
    if (!isGmail(email)) {
      setError("Please use your Gmail address (ending in @gmail.com).");
      return;
    }
    setState("sending");
    const { error: err } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { shouldCreateUser: true, emailRedirectTo: appUrl(returnTo.startsWith("/") ? returnTo : "/") },
    });
    if (err) {
      setState("idle");
      setError(
        /rate|limit|too many/i.test(err.message)
          ? "Too many sign-in emails were sent just now. Please wait a few minutes and try again."
          : err.message,
      );
      return;
    }
    setState("sent");
  };

  if (state === "sent") {
    return (
      <div className="rounded-lg border border-border p-5 text-center">
        <MailCheck className="mx-auto h-8 w-8 text-primary" />
        <p className="mt-3 text-sm font-medium">Check your Gmail</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          We sent a sign-in link to <span className="font-medium text-foreground">{email.trim()}</span>. Open it on this
          phone or computer and you'll be signed in. Check Spam if it isn't in your inbox within a minute.
        </p>
        <button type="button" onClick={() => setState("idle")} className="mt-4 text-xs text-primary hover:underline">
          Use a different address
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={send} className="space-y-4">
      {error ? <div className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</div> : null}
      <div className="space-y-2">
        <Label htmlFor="gmail">Gmail address</Label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id="gmail"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-12 pl-10"
            required
          />
        </div>
      </div>
      <Button type="submit" className="h-12 w-full" disabled={state === "sending"}>
        {state === "sending" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        Continue with Gmail
      </Button>
      <p className="text-center text-xs text-muted-foreground">No password needed — we email you a one-tap sign-in link.</p>
    </form>
  );
}
