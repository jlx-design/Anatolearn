import { createClientFromRequest } from '../lib/base44.ts';
import { isAdminUser } from '../lib/admin.ts';
import { derivedAnswer } from '../lib/stationMarking.ts';

// Admin upkeep of the station bank: add, correct, hide or remove a numbered key.
// Everything the steeplechase marks against is editable here, so the bank can keep
// growing without touching code.

const text = (value: unknown, max = 200) => String(value ?? '').trim().slice(0, max);

export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!(user.role === 'admin' || isAdminUser(user))) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const action = text(body.action, 20);
    const id = text(body.id, 40);

    if (action === 'delete') {
      if (!/^[a-f0-9]{24}$/i.test(id)) return Response.json({ error: 'Invalid station' }, { status: 400 });
      await base44.asServiceRole.entities.StationKey.delete(id);
      return Response.json({ deleted: id });
    }

    if (action === 'set_status') {
      if (!/^[a-f0-9]{24}$/i.test(id)) return Response.json({ error: 'Invalid station' }, { status: 400 });
      const status = body.status === 'hidden' ? 'hidden' : 'active';
      await base44.asServiceRole.entities.StationKey.update(id, { status });
      return Response.json({ id, status });
    }

    if (action !== 'create' && action !== 'update') {
      return Response.json({ error: 'Unknown action' }, { status: 400 });
    }

    const structure = text(body.structure);
    if (!structure) return Response.json({ error: 'The legend name is required' }, { status: 400 });

    const number = Number(body.number);
    if (!Number.isFinite(number) || number < 1 || number > 999) {
      return Response.json({ error: 'The number must be between 1 and 999' }, { status: 400 });
    }

    const payload: any = {
      number: Math.round(number),
      structure,
      answer: text(body.answer) || derivedAnswer(structure),
      accepted_answers: (Array.isArray(body.accepted_answers) ? body.accepted_answers : [])
        .map((value: unknown) => text(value, 120))
        .filter(Boolean)
        .slice(0, 12),
      status: body.status === 'hidden' ? 'hidden' : 'active',
    };

    if (action === 'create') {
      const imageId = text(body.image_id, 40);
      if (!/^[a-f0-9]{24}$/i.test(imageId)) return Response.json({ error: 'Choose a specimen' }, { status: 400 });
      const image: any = await base44.asServiceRole.entities.AnatomicalImage.get(imageId).catch(() => null);
      if (!image) return Response.json({ error: 'Specimen not found' }, { status: 404 });

      const existing: any = await base44.asServiceRole.entities.StationKey.filter(
        { image_id: imageId, number: payload.number },
        { limit: 1 },
      );
      const clashes = Array.isArray(existing) ? existing : existing.items || [];
      if (clashes.length) {
        return Response.json({ error: `Number ${payload.number} is already used on this specimen` }, { status: 400 });
      }

      const station = await base44.asServiceRole.entities.StationKey.create({
        ...payload,
        image_id: imageId,
        region: image.region || '',
        source: 'manual',
      });
      return Response.json({ station });
    }

    if (!/^[a-f0-9]{24}$/i.test(id)) return Response.json({ error: 'Invalid station' }, { status: 400 });
    const current: any = await base44.asServiceRole.entities.StationKey.get(id).catch(() => null);
    if (!current) return Response.json({ error: 'Station not found' }, { status: 404 });

    // Renumbering must not put two stations on the same number of one specimen.
    if (Number(current.number) !== payload.number) {
      const siblings: any = await base44.asServiceRole.entities.StationKey.filter(
        { image_id: current.image_id, number: payload.number },
        { limit: 5 },
      );
      const rows: any[] = Array.isArray(siblings) ? siblings : siblings.items || [];
      if (rows.some((row) => row.id !== id)) {
        return Response.json({ error: `Number ${payload.number} is already used on this specimen` }, { status: 400 });
      }
    }

    const station = await base44.asServiceRole.entities.StationKey.update(id, payload).catch(() => null);
    if (!station) return Response.json({ error: 'Station not found' }, { status: 404 });
    return Response.json({ station });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
}
