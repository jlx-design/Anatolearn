// Server-side administrator identity.
// The anatomy platform has exactly one administrator identity. Access is never
// decided by browser code: every admin function and every content write is
// checked on the server (RLS role rules + the checks below).
export const ADMIN_EMAILS = ['jnyaope@gmail.com', 'jnyoape@gmail.com'];

export function isAdminEmail(email) {
  return !!email && ADMIN_EMAILS.includes(String(email).toLowerCase().trim());
}

// An administrator must also have passed two-step verification on this sign-in.
export function isAdminUser(user) {
  return !!user && isAdminEmail(user.email) && user.aal === 'aal2';
}
