import { useEffect, useState } from "react";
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

export default function GoogleSignIn({ onClick }) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    let alive = true;
    googleEnabled().then((on) => alive && setEnabled(on));
    return () => {
      alive = false;
    };
  }, []);
  if (!enabled) return null;
  return (
    <>
      <Button variant="outline" className="w-full h-12 text-sm font-medium mb-6" onClick={onClick}>
        <GoogleIcon className="w-5 h-5 mr-2" />
        Continue with Google
      </Button>

      <div className="relative mb-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-3 text-muted-foreground">or</span>
        </div>
      </div>
    </>
  );
}
