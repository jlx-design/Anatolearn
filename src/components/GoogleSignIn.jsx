import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import GoogleIcon from "@/components/GoogleIcon";
import { SUPABASE_KEY, SUPABASE_URL } from "@/api/supabaseClient";

// Shown only once Google is switched on in Supabase (Authentication → Providers → Google),
// so students never land on a "provider is not enabled" error page.
let cached = null;
function googleEnabled() {
  if (!cached) {
    cached = fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } })
      .then((r) => (r.ok ? r.json() : {}))
      .then((s) => Boolean(s?.external?.google))
      .catch(() => false);
  }
  return cached;
}

/** null while checking, then true/false. */
export function useGoogleEnabled() {
  const [enabled, setEnabled] = useState(null);
  useEffect(() => {
    let alive = true;
    googleEnabled().then((on) => alive && setEnabled(on));
    return () => {
      alive = false;
    };
  }, []);
  return enabled;
}

// When Google is on, it is the only way in (email and password are hidden).
export default function GoogleSignIn({ onClick, enabled }) {
  if (enabled === null) return <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;
  if (!enabled) return null;
  return (
    <>
      <Button variant="outline" className="w-full h-12 text-sm font-medium mb-6" onClick={onClick}>
        <GoogleIcon className="w-5 h-5 mr-2" />
        Continue with Google
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        Use your Gmail account. New students get an account automatically the first time they sign in.
      </p>
    </>
  );
}
