import { createClientFromRequest } from '../lib/base44.ts';
import { isAdminEmail } from '../lib/admin.ts';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const adminIdentity = isAdminEmail(user.email);
    const isAdmin = adminIdentity && user.aal === 'aal2';
    if (adminIdentity && user.role !== 'admin' && !user.admin_mfa_pending) {
      // Keep the platform role aligned with the single administrator identity.
      await base44.asServiceRole.entities.User.update(user.id, { role: 'admin' }).catch(() => {});
    }

    return Response.json({
      isAdmin,
      mfaRequired: adminIdentity && !isAdmin,
      email: user.email,
      role: isAdmin ? 'admin' : user.role,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
