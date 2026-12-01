import { createClientFromRequest } from '../lib/base44.ts';
import { isAdminUser } from '../lib/admin.ts';

const PIN_SCHEMA = {
  type: 'object',
  properties: {
    image_summary: { type: 'string' },
    pins: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          x: { type: 'number' },
          y: { type: 'number' },
          prompt: { type: 'string' },
          structure: { type: 'string' },
          accepted_answers: { type: 'array', items: { type: 'string' } },
          category: { type: 'string' },
          explanation: { type: 'string' },
          relationships: { type: 'string' },
          clinical_relevance: { type: 'string' },
          confidence: { type: 'number' },
          uncertain: { type: 'boolean' },
        },
        required: ['x', 'y', 'structure'],
      },
    },
  },
  required: ['pins'],
};

const CATEGORIES = ['Bone', 'Muscle', 'Nerve', 'Vessel', 'Organ', 'Joint', 'Ligament', 'Cartilage', 'Space', 'Other'];

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

function cleanPins(rawPins, limit) {
  const list = Array.isArray(rawPins) ? rawPins : [];
  return list
    .filter((pin) => pin && typeof pin.structure === 'string' && pin.structure.trim())
    .slice(0, limit)
    .map((pin, index) => {
      const confidence = Number.isFinite(Number(pin.confidence)) ? clamp(Number(pin.confidence), 0, 1) : 0.5;
      const accepted = Array.isArray(pin.accepted_answers)
        ? [...new Set(pin.accepted_answers.filter((a) => typeof a === 'string' && a.trim()).map((a) => a.trim()))].slice(0, 8)
        : [];
      const category = CATEGORIES.find((c) => c.toLowerCase() === String(pin.category || '').toLowerCase()) || 'Other';
      return {
        number: index + 1,
        x: clamp(Number(pin.x) || 0.5, 0.02, 0.98),
        y: clamp(Number(pin.y) || 0.5, 0.02, 0.98),
        prompt: (pin.prompt || 'Identify the structure indicated.').trim(),
        structure: pin.structure.trim(),
        accepted_answers: accepted,
        category,
        explanation: (pin.explanation || '').trim(),
        relationships: (pin.relationships || '').trim(),
        clinical_relevance: (pin.clinical_relevance || '').trim(),
        confidence,
        needs_review: Boolean(pin.uncertain) || confidence < 0.65,
      };
    });
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!isAdminUser(user)) return Response.json({ error: 'Administrator access only' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
    const region = typeof body.region === 'string' ? body.region.trim() : 'General anatomy';
    const topic = typeof body.topic === 'string' ? body.topic.trim() : 'Practical identification';
    const guidance = typeof body.guidance === 'string' ? body.guidance.trim().slice(0, 600) : '';
    const requested = Number(body.count) || 8;
    const count = Math.round(clamp(requested, 1, 30));

    if (!/^https?:\/\//i.test(imageUrl)) {
      return Response.json({ error: 'A public image URL is required' }, { status: 400 });
    }

    const prompt = `You are a senior anatomy demonstrator preparing a university spotter (practical) examination from a real anatomical specimen photograph.

REGION: ${region}
TOPIC: ${topic}
IMAGE: the attached photograph. It may be a cadaveric dissection, an osteology specimen, an illustration, a radiograph or a histological section.
${guidance ? `DEMONSTRATOR NOTES: ${guidance}` : ''}

TASK
Propose ${count} numbered identification points on structures that are genuinely visible and discernible in this exact image. Follow these rules strictly:

1. NEVER invent a structure you cannot see. A missing pin is far better than a hallucinated one.
2. Coordinates: x and y are fractions of the image, x from the LEFT edge (0-1), y from the TOP edge (0-1). Place each point precisely ON the structure it identifies, not on the label or the background.
3. Spread the points across the region shown. Avoid clustering several pins on one structure.
4. Structure name: use full, internationally accepted anatomical terminology (Terminologia Anatomica), e.g. "Long head of biceps brachii", not "biceps".
5. accepted_answers: 2-5 genuine alternative spellings or accepted synonyms learners could reasonably write (e.g. "Biceps brachii", "Biceps muscle"). Do not add unrelated structures.
6. category: exactly one of ${CATEGORIES.join(', ')}.
7. explanation: 2-4 sentences of precise anatomy — for a muscle include origin, insertion, action and innervation; for a bone include key landmarks and articulations; for a nerve or vessel include course and distribution.
8. relationships: one or two sentences on neighbouring structures, boundaries or what passes nearby (this is what spotter examiners test next).
9. clinical_relevance: one sentence on a fracture, entrapment, injury or surgical approach involving it. Leave empty only if there is genuinely none.
10. confidence: your honest 0-1 confidence that the point sits on the structure named. Set uncertain=true for anything below 0.75 or where the specimen is ambiguous, poorly preserved or partly obscured. The administrator reviews every pin before publication.
11. prompt: the wording the student sees, written as an examiner would, e.g. "Identify the structure indicated by pin 1" or "Name the nerve that lies posterior to the indicated structure." Match the wording to what the pin marks.

Return only the structured object requested.`;

    const raw = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      file_urls: [imageUrl],
      response_json_schema: PIN_SCHEMA,
    });

    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const pins = cleanPins(parsed?.pins, count);

    if (!pins.length) {
      return Response.json({ pins: [], summary: parsed?.image_summary || '' }, { status: 200 });
    }

    return Response.json({
      pins,
      summary: typeof parsed?.image_summary === 'string' ? parsed.image_summary : '',
      uncertain: pins.filter((p) => p.needs_review).length,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
