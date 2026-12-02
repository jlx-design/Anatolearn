# JLn Anatolearn

Anatomy spotter and steeplechase trainer.

- **Live site:** https://jlx-design.github.io/Anatolearn/
- **Frontend:** React + Vite, built and published to GitHub Pages by `.github/workflows/pages.yml` on every push to `main`.
- **Backend:** Supabase project `yturkmopcxrbnkzfmcfx` (database, sign-in, file storage, edge functions).
- **AI:** Google Gemini, called only from the edge functions.

## One-time setup

1. **Gemini key** — Supabase dashboard → Edge Functions → Secrets → add `GEMINI_API_KEY`.
   Optional: `GEMINI_MODEL` (defaults to `gemini-2.5-flash`).
2. **Sign-in redirect** — Supabase dashboard → Authentication → URL Configuration:
   - Site URL: `https://jlx-design.github.io/Anatolearn/`
   - Redirect URLs: `https://jlx-design.github.io/Anatolearn/**`
3. **Admin** — register with `jnyoape@gmail.com` (or `jnyaope@gmail.com`); that account becomes admin automatically.
   Other admin emails are listed in the SQL function `public.admin_emails()`.
4. **Google sign-in (optional)** — Authentication → Providers → Google, with your own Google OAuth client.

## Free-tier notes

- `keep-alive.yml` pings the API once a day so the free Supabase project is never paused for inactivity.
- Supabase's built-in email sender is limited to a few emails per hour. For real sign-up traffic add a free
  SMTP provider (e.g. Resend) under Authentication → Emails → SMTP settings.
- The AI tutor is capped at 25 questions per student per day to stay inside Gemini's free quota.

## Changing the backend

Edge function sources live in `supabase/handlers` and `supabase/lib`.

```sh
npm run functions:build   # assembles supabase/functions/{api,ai}
git commit -am "..." && git push
```

The deployed `api` and `ai` functions import their code from this repository at a pinned commit, so after
pushing, redeploy each with a one-line `index.ts` pointing at the new commit hash.

## Data

`supabase/seed/content.json` holds the specimen library and station keys copied from the original app.
