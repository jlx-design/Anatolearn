import { createClientFromRequest } from '../lib/base44.ts';

// Public landing-page counters: aggregate counts of published teaching content only.
// No records, no user data — safe to expose to a signed-out visitor.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);

    const [plates, points, papers, marked] = await Promise.all([
      base44.asServiceRole.entities.AnatomicalImage.count({ status: 'published' }),
      base44.asServiceRole.entities.Pin.count({ status: 'approved' }),
      base44.asServiceRole.entities.PracticalExam.count({ status: 'published' }),
      base44.asServiceRole.entities.Attempt.count({}),
    ]);

    return Response.json({
      plates: Number(plates) || 0,
      points: Number(points) || 0,
      papers: Number(papers) || 0,
      marked: Number(marked) || 0,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
