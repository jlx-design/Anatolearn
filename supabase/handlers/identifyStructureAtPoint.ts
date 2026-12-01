import { createClientFromRequest } from '../lib/base44.ts';
import { isAdminUser } from '../lib/admin.ts';

const CATEGORIES = ['Bone', 'Muscle', 'Nerve', 'Vessel', 'Organ', 'Joint', 'Ligament', 'Cartilage', 'Space', 'Other'];

const SCHEMA = {
  type: 'object',
  properties: {
    structure: { type: 'string' },
    accepted_answers: { type: 'array', items: { type: 'string' } },
    category: { type: 'string', enum: CATEGORIES },
    confidence: { type: 'number' },
    ambiguous: { type: 'boolean' },
    observations: { type: 'string' },
    explanation: { type: 'string' },
    relationships: { type: 'string' },
    clinical_relevance: { type: 'string' },
    alternatives: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          structure: { type: 'string' },
          confidence: { type: 'number' },
        },
        required: ['structure'],
      },
    },
  },
  required: ['structure', 'category', 'confidence', 'ambiguous'],
};

const clean = (value, max = 600) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const clamp = (value) => Math.min(Math.max(Number(value) || 0, 0), 1);
const isUrl = (value) => typeof value === 'string' && /^https?:\/\//i.test(value.trim());

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!isAdminUser(user)) return Response.json({ error: 'Administrator access only' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const tightUrl = isUrl(body.tightUrl) ? body.tightUrl.trim() : '';
    if (!tightUrl) return Response.json({ error: 'A magnified crop of the pinned point is required' }, { status: 400 });
    const wideUrl = isUrl(body.wideUrl) ? body.wideUrl.trim() : '';

    const focusX = Math.round(clamp(body.focusX ?? 0.5) * 100);
    const focusY = Math.round(clamp(body.focusY ?? 0.5) * 100);
    const region = clean(body.region, 80);
    const topic = clean(body.topic, 80);
    const hint = clean(body.hint, 200);

    const prompt = `You are a senior anatomy demonstrator marking a spotter pin on a human cadaveric dissection. An examiner placed a pin on ONE structure and wants only that structure named.

IMAGE 1 is a magnified square crop taken from the original photograph at its native resolution, centred on the selected point. The selected point lies at ${focusX}% from the left and ${focusY}% from the top of IMAGE 1 — identify the single structure at that point.
${wideUrl ? 'IMAGE 2 is a wider crop of the same photograph centred on the same point, showing the dissection context, neighbouring structures and the layer being demonstrated.' : ''}
${region ? `Examiner context: region — ${region}${topic ? `, topic — ${topic}` : ''}.` : ''}${hint ? ` Examiner note: ${hint}` : ''}

RULES
1. Name ONLY the structure at the selected point. Do not name the most prominent or most famous structure in the picture — the whole picture is not the question. If the point sits on the belly of a muscle 3 cm from the highlighted nerve, the answer is that muscle.
2. Work from the point outwards: describe to yourself what tissue the point is on, then the boundaries it meets within a few millimetres, then the neighbouring structures. Name the structure whose tissue actually contains the point.
3. Distinguish neighbouring structures of different types: muscle belly vs tendon vs aponeurosis, nerve vs vessel, artery vs vein, ligament vs capsular thickening, bone vs cartilage, fascial plane vs empty space.
4. Respect dissection depth and the layer on display. If only the superficial layer is dissected, do not name a deep structure you cannot see.
5. If the point falls in a fascial plane, a gap between structures, a cut edge, shadow, blood clot, instrument, or an area too blurred to resolve: set ambiguous to true, say so plainly in observations ("point lies between X and Y"), and keep confidence below 0.45. Never paper over uncertainty with a confident answer.
6. confidence is your honest 0-1 certainty that the named structure is exactly under the point. Use below 0.5 when the boundary is genuinely arguable.
7. accepted_answers: up to 6 alternative answers an examiner would accept for the same structure (synonyms, eponyms, "long head of biceps brachii" / "biceps brachii" style variants). Do not include neighbouring structures as accepted answers.
8. alternatives: the 1-2 next most likely structures at that point with their confidence, or an empty array.
9. observations: one or two sentences describing exactly what the point sits on and the nearest boundaries — the examiner uses this to verify your answer.
10. explanation: the anatomy of the structure (attachments, action, innervation or supply) shown to the student after marking.
11. relationships and clinical_relevance: one or two sentences each, exam-relevant.

Return only the structured object requested.`;

    const fileUrls = wideUrl ? [tightUrl, wideUrl] : [tightUrl];

    const raw = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      file_urls: fileUrls,
      response_json_schema: SCHEMA,
    });

    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const ambiguous = Boolean(parsed?.ambiguous);
    let confidence = clamp(parsed?.confidence);
    if (ambiguous && confidence > 0.45) confidence = 0.45;

    const requestedCategory = clean(parsed?.category, 40).toLowerCase();
    const category = CATEGORIES.find((item) => item.toLowerCase() === requestedCategory) || 'Other';

    const accepted = Array.isArray(parsed?.accepted_answers)
      ? parsed.accepted_answers
          .map((answer) => clean(answer, 80))
          .filter(Boolean)
          .slice(0, 6)
      : [];

    const alternatives = Array.isArray(parsed?.alternatives)
      ? parsed.alternatives
          .map((item) => ({ structure: clean(item?.structure, 80), confidence: clamp(item?.confidence) }))
          .filter((item) => item.structure)
          .slice(0, 2)
      : [];

    const structure = clean(parsed?.structure, 100);

    return Response.json({
      structure,
      accepted_answers: accepted.filter((answer) => answer.toLowerCase() !== structure.toLowerCase()),
      category,
      confidence,
      ambiguous,
      observations: clean(parsed?.observations, 400),
      explanation: clean(parsed?.explanation, 900),
      relationships: clean(parsed?.relationships, 600),
      clinical_relevance: clean(parsed?.clinical_relevance, 600),
      alternatives,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
