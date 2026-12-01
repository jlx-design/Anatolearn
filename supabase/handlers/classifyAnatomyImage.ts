import { createClientFromRequest } from '../lib/base44.ts';
import { isAdminUser } from '../lib/admin.ts';

const REGIONS = [
  { id: 'upper_limb', name: 'Upper Limb', topics: ['Pectoral region', 'Axilla', 'Brachial plexus', 'Scapular region', 'Arm — anterior compartment', 'Arm — posterior compartment', 'Cubital fossa', 'Forearm — anterior compartment', 'Forearm — posterior compartment', 'Wrist and hand', 'Palm of the hand', 'Dorsum of the hand', 'Upper limb joints'] },
  { id: 'lower_limb', name: 'Lower Limb', topics: ['Gluteal region', 'Thigh — anterior compartment', 'Thigh — medial compartment', 'Thigh — posterior compartment', 'Femoral triangle', 'Popliteal fossa', 'Leg — anterior compartment', 'Leg — lateral compartment', 'Leg — posterior compartment', 'Ankle and foot', 'Lower limb joints', 'Lumbosacral plexus'] },
  { id: 'thorax', name: 'Thorax', topics: ['Thoracic wall', 'Intercostal spaces', 'Mediastinum', 'Heart and great vessels', 'Lungs and pleura', 'Diaphragm'] },
  { id: 'abdomen', name: 'Abdomen', topics: ['Anterior abdominal wall', 'Inguinal region', 'Peritoneal cavity', 'Stomach and intestines', 'Liver, pancreas and spleen', 'Posterior abdominal wall', 'Kidneys and suprarenal glands'] },
  { id: 'pelvis_perineum', name: 'Pelvis & Perineum', topics: ['Pelvic walls', 'Pelvic floor', 'Pelvic organs', 'Internal iliac vessels', 'Perineum', 'Anal canal'] },
  { id: 'head_neck', name: 'Head & Neck', topics: ['Scalp and face', 'Parotid region', 'Triangles of the neck', 'Cervical fascia and deep neck', 'Cranial nerves', 'Oral cavity and pharynx', 'Orbit', 'Temporal and infratemporal regions'] },
  { id: 'back', name: 'Back & Vertebral Column', topics: ['Superficial back muscles', 'Deep back muscles', 'Vertebral column', 'Spinal cord and meninges', 'Spinal nerves'] },
  { id: 'neuroanatomy', name: 'Neuroanatomy', topics: ['Brain', 'Spinal cord', 'Meninges', 'Cranial nerves', 'Major neural pathways'] },
  { id: 'histology', name: 'Histology & Embryology', topics: ['Histology', 'Embryology'] },
];

const IMAGE_CATEGORIES = [
  'Anatomical illustration', 'Bone photograph', 'Muscle diagram', 'Cadaveric dissection',
  'Histological image', 'Radiological image', 'Cross-sectional image', 'Clinical photograph',
];

const VIEWS = [
  'Anterior view', 'Posterior view', 'Medial view', 'Lateral view', 'Superior view',
  'Inferior view', 'Cross-section', 'Longitudinal section',
];

const SCHEMA = {
  type: 'object',
  properties: {
    region: { type: 'string', enum: REGIONS.map((r) => r.id) },
    topic: { type: 'string' },
    category: { type: 'string', enum: IMAGE_CATEGORIES },
    view: { type: 'string', enum: VIEWS },
    title: { type: 'string' },
    description: { type: 'string' },
    learning_objectives: { type: 'string' },
    confidence: { type: 'number' },
    rationale: { type: 'string' },
  },
  required: ['region', 'topic', 'category', 'view', 'title'],
};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const clean = (value, max = 400) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!isAdminUser(user)) return Response.json({ error: 'Administrator access only' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const imageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
    if (!/^https?:\/\//i.test(imageUrl)) {
      return Response.json({ error: 'A public image URL is required' }, { status: 400 });
    }

    const regionMenu = REGIONS.map((r) => `${r.id}: ${r.name} (topics: ${r.topics.join('; ')})`).join('\n');

    const prompt = `You are a senior anatomy demonstrator cataloguing a specimen photograph for a university practical (spotter) examination library. Examine the attached image and file it correctly.

REGIONS AND THEIR TOPICS (use the region id for "region", and pick "topic" from that region's own topic list):
${regionMenu}

IMAGE CATEGORIES: ${IMAGE_CATEGORIES.join(', ')}
VIEWS: ${VIEWS.join(', ')}

RULES
1. Classify what is actually shown. Cadaveric dissections, prosections, articulated bones, histological sections, radiographs and illustrations all look different — name the technique you actually observe, not the one you expect.
2. "region" must be one of the region ids above, chosen from the body region the specimen belongs to. If the same structure could belong to two regions, choose the region the dissection is centred on.
3. "topic" must be one of the topics listed for the region you chose. Never invent a topic.
4. "category" must be exactly one of the categories above.
5. "view" must be exactly one of the views above — the direction the specimen is viewed from (a radiograph taken front-on is an anterior view).
6. "title": 4-9 words, an exam-catalogue style caption, e.g. "Anterior view of the left shoulder region" or "Transverse section of the mid-thigh".
7. "description": 1-2 sentences naming what the specimen shows and the technique used.
8. "learning_objectives": 1-2 sentences beginning with a verb, describing what a student should be able to identify on this specimen.
9. "confidence": your honest 0-1 confidence in the region and category. Lower it when the image is cropped, blurred, oddly framed or shows no identifiable anatomy.
10. "rationale": one sentence on what in the image drove your classification.

If the image contains no identifiable anatomical specimen (a blank, a logo, a document), still classify it as best you can and set confidence below 0.3.

Return only the structured object requested.`;

    const raw = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      file_urls: [imageUrl],
      response_json_schema: SCHEMA,
    });

    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;

    const requestedRegion = clean(parsed?.region, 40).toLowerCase();
    const region =
      REGIONS.find((r) => r.id === requestedRegion) ||
      REGIONS.find((r) => r.name.toLowerCase() === requestedRegion) ||
      null;

    const rawTopic = clean(parsed?.topic, 60);
    const topic = region
      ? region.topics.find((t) => t.toLowerCase() === rawTopic.toLowerCase()) ||
        region.topics.find(
          (t) => rawTopic && (t.toLowerCase().includes(rawTopic.toLowerCase()) || rawTopic.toLowerCase().includes(t.toLowerCase())),
        ) ||
        ''
      : '';

    const requestedCategory = clean(parsed?.category, 60).toLowerCase();
    const category = IMAGE_CATEGORIES.find((c) => c.toLowerCase() === requestedCategory) || '';

    const requestedView = clean(parsed?.view, 40).toLowerCase();
    const view = VIEWS.find((v) => v.toLowerCase() === requestedView) || '';

    const confidence = Number.isFinite(Number(parsed?.confidence)) ? clamp(Number(parsed.confidence), 0, 1) : null;

    return Response.json({
      region: region?.id || '',
      region_name: region?.name || '',
      topic,
      category,
      view,
      title: clean(parsed?.title, 120),
      description: clean(parsed?.description, 400),
      learning_objectives: clean(parsed?.learning_objectives, 400),
      confidence,
      rationale: clean(parsed?.rationale, 300),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
