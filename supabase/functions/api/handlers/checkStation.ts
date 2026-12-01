import { createClientFromRequest } from '../lib/base44.ts';
import { markStation } from '../lib/stationMarking.ts';

// Marks one practice answer on the server and returns the verdict with the correct name.
// The marking rules live in lib/stationMarking.ts so every paper type agrees.
export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const body = await req.json().catch(() => ({}));
    const keyId = String(body.keyId || '');
    if (!/^[a-f0-9]{24}$/i.test(keyId)) return Response.json({ error: 'Invalid station' }, { status: 400 });
    const key: any = await base44.asServiceRole.entities.StationKey.get(keyId).catch(() => null);
    if (!key) return Response.json({ error: 'Station not found' }, { status: 404 });
    const graded = markStation(String(body.answer || '').slice(0, 300), key);
    return Response.json({ verdict: graded.verdict, score: graded.score, structure: graded.structure, number: key.number });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
}
