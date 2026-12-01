import { createClientFromRequest } from '../lib/base44.ts';

// The station bank, without answers, so students can never read the key.
// A station is only playable when its specimen is published AND carries a numbered key
// diagram — otherwise the student has no way to find the number. Filtering here keeps
// every screen (library, exams, steeplechase) honest as the bank grows.
// mode: 'summary' returns counts only, for screens that just need tallies.

const isLive = (image: any) => Boolean(image && image.labelled_file_url && image.status !== 'draft');

export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const summaryOnly = String(body?.mode || '') === 'summary';

    const keyPage: any = await base44.asServiceRole.entities.StationKey.filter({ status: 'active' }, { limit: 5000 });
    const keys: any[] = Array.isArray(keyPage) ? keyPage : keyPage.items || [];
    const imageIds = [...new Set(keys.map((k) => k.image_id).filter(Boolean))];

    const imgPage: any = imageIds.length
      ? await base44.asServiceRole.entities.AnatomicalImage.filter({ id: { $in: imageIds } }, { limit: 2000 })
      : { items: [] };
    const images: any[] = Array.isArray(imgPage) ? imgPage : imgPage.items || [];
    const playable = new Map(images.filter(isLive).map((image) => [image.id, image]));

    const stations = keys.filter((key) => playable.has(key.image_id));
    const regions: Record<string, number> = {};
    const perImage: Record<string, number> = {};
    for (const station of stations) {
      const region = station.region || 'other';
      regions[region] = (regions[region] || 0) + 1;
      perImage[station.image_id] = (perImage[station.image_id] || 0) + 1;
    }

    if (summaryOnly) {
      return Response.json({ summary: { total: stations.length, regions, images: perImage } });
    }

    return Response.json({
      total: stations.length,
      regions,
      images: Object.fromEntries(
        [...playable.values()].map((image) => [
          image.id,
          {
            id: image.id,
            title: image.title,
            region: image.region,
            file_url: image.file_url,
            labelled_file_url: image.labelled_file_url,
          },
        ]),
      ),
      stations: stations.map((key) => ({
        id: key.id,
        image_id: key.image_id,
        number: key.number,
        region: key.region,
        bassett_no: key.bassett_no,
      })),
    });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
}
