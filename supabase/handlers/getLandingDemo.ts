import { createClientFromRequest } from '../lib/base44.ts';

// Public demonstration data for the landing page: one published plate and the
// numbered points already approved on it. No unpublished or personal data.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);

    const { items: pins } = await base44.asServiceRole.entities.Pin.filter(
      { status: 'approved' },
      { sort: 'number', limit: 80 },
    );
    if (!pins?.length) return Response.json({ image: null, pins: [] });

    const counts = new Map();
    for (const pin of pins) {
      if (!pin.image_id) continue;
      counts.set(pin.image_id, (counts.get(pin.image_id) || 0) + 1);
    }
    if (!counts.size) return Response.json({ image: null, pins: [] });

    const [imageId] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    const image = await base44.asServiceRole.entities.AnatomicalImage
      .get(imageId)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!image || image.status !== 'published') return Response.json({ image: null, pins: [] });

    return Response.json({
      image: { id: image.id, title: image.title, region: image.region || '', file_url: image.file_url },
      pins: pins
        .filter((pin) => pin.image_id === imageId)
        .slice(0, 5)
        .map((pin) => ({
          id: pin.id,
          number: Number(pin.number) || 0,
          x: Number(pin.x) || 0,
          y: Number(pin.y) || 0,
          structure: pin.structure || '',
        })),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
