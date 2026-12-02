// Shared by the auth pages (Login, Register). Keep the redirect validation in one
// place — it is security-sensitive and easy to drift.
import { appHref, BASE_PATH } from '@/api/supabaseClient';

// Resolve ?returnTo= to a safe in-app path (e.g. "/steeplechase"), else "/".
// A value like /.//evil.com or /\evil.com parses same-origin but normalizes to a
// protocol-relative //evil.com — so require exactly one leading slash.
export function safeReturnTo() {
  const raw = new URLSearchParams(window.location.search).get("returnTo");
  if (!raw) return "/";
  try {
    const url = new URL(raw, window.location.origin);
    if (url.origin !== window.location.origin) return "/";
    let path = url.pathname + url.search;
    if (BASE_PATH && path.startsWith(BASE_PATH + "/")) path = path.slice(BASE_PATH.length);
    if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return "/";
    return path;
  } catch {
    return "/";
  }
}

// Full browser address for an in-app path (adds the GitHub Pages sub-path).
export const hrefFor = (path) => appHref(path || "/");
