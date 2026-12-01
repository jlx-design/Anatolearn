import { createClientFromRequest } from '../lib/base44.ts';
import { syncQuestionCounts } from '../lib/examQuestions.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((error) => error.status === 401 ? null : Promise.reject(error));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    const body = await req.json().catch(() => ({}));
    if (body.pinId) {
      if (!/^[a-f0-9]{24}$/i.test(body.pinId)) return Response.json({ error: 'Invalid question.' }, { status: 400 });
      const pin = await base44.entities.Pin.get(body.pinId).catch((error) => error.status === 404 ? null : Promise.reject(error));
      if (!pin) return Response.json({ error: 'Question not found.' }, { status: 404 });
      if (body.action === 'delete') await base44.entities.Pin.delete(pin.id);
      else if (body.action === 'set_status') {
        if (!['approved', 'draft'].includes(body.status)) return Response.json({ error: 'Invalid status.' }, { status: 400 });
        await base44.entities.Pin.update(pin.id, { status: body.status, needs_review: body.status === 'draft', verification_status: body.status === 'approved' ? 'verified' : 'unverified' });
      } else return Response.json({ error: 'Unsupported action.' }, { status: 400 });
      const approved = await syncQuestionCounts(base44, pin.image_id);
      return Response.json({ approved, status: body.status || 'deleted' });
    }
    if (!/^[a-f0-9]{24}$/i.test(body.imageId || '') || !Array.isArray(body.pins) || body.pins.length > 80) return Response.json({ error: 'Select a specimen and supply up to 80 questions.' }, { status: 400 });
    const image = await base44.entities.AnatomicalImage.get(body.imageId).catch((error) => error.status === 404 ? null : Promise.reject(error));
    if (!image) return Response.json({ error: 'Specimen not found.' }, { status: 404 });
    const existingPage = await base44.entities.Pin.filter({ image_id: image.id }, { limit: 80 });
    if (existingPage.has_more) return Response.json({ error: 'This specimen has more than 80 questions; no changes were made.' }, { status: 400 });
    const existingIds = new Set(existingPage.items.map((pin) => pin.id));
    const seen = new Set();
    const records = [];
    for (const [index, pin] of body.pins.entries()) {
      if (!pin || typeof pin.structure !== 'string' || !pin.structure.trim()) return Response.json({ error: `Question ${index + 1} needs a correct answer. Nothing was removed.` }, { status: 400 });
      if (![pin.x, pin.y].every((value) => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1)) return Response.json({ error: `Place question ${index + 1} on the specimen.` }, { status: 400 });
      if (pin.id && (!existingIds.has(pin.id) || seen.has(pin.id))) return Response.json({ error: 'A question does not belong to this specimen or appears twice. Reload before saving.' }, { status: 400 });
      if (pin.id) seen.add(pin.id);
      const marks = Number(pin.marks ?? 1);
      if (!Number.isFinite(marks) || marks < 1 || marks > 100) return Response.json({ error: `Question ${index + 1} needs marks between 1 and 100.` }, { status: 400 });
      const status = pin.status === 'draft' ? 'draft' : 'approved';
      const record = {
        ...(pin.id ? { id: pin.id } : {}), image_id: image.id, image_title: image.title,
        region: image.region || '', number: index + 1, x: pin.x, y: pin.y,
        prompt: String(pin.prompt || 'Identify the structure indicated.').trim().slice(0, 1000),
        structure: pin.structure.trim().slice(0, 300),
        accepted_answers: Array.isArray(pin.accepted_answers) ? pin.accepted_answers.filter((value) => typeof value === 'string').map((value) => value.trim().slice(0, 300)).filter(Boolean).slice(0, 30) : [],
        category: String(pin.category || 'Other').slice(0, 60),
        explanation: String(pin.explanation || '').slice(0, 5000), relationships: String(pin.relationships || '').slice(0, 3000),
        clinical_relevance: String(pin.clinical_relevance || '').slice(0, 3000),
        structure_id: String(pin.structure_id || '').slice(0, 120), structure_latin: String(pin.structure_latin || '').slice(0, 300),
        question_type: pin.question_type === 'multiple_choice' ? 'multiple_choice' : 'free_text',
        options: Array.isArray(pin.options) ? pin.options.filter((value) => typeof value === 'string').slice(0, 10).map((value) => value.slice(0, 300)) : [],
        needs_review: status === 'draft', verification_status: status === 'approved' ? 'verified' : 'unverified', status, marks,
        ...(typeof pin.confidence === 'number' && Number.isFinite(pin.confidence) ? { confidence: Math.max(0, Math.min(1, pin.confidence)) } : {}),
      };
      records.push(record);
    }
    const updates = records.filter((pin) => pin.id);
    const additions = records.filter((pin) => !pin.id);
    // Keep existing question IDs and never delete the saved key before writes succeed.
    if (updates.length) await base44.entities.Pin.bulkUpdate(updates);
    if (additions.length) await base44.entities.Pin.bulkCreate(additions);
    const removedIds = [...existingIds].filter((id) => !seen.has(id));
    if (removedIds.length) await base44.entities.Pin.deleteMany({ image_id: image.id, id: { $in: removedIds } });
    const approved = await syncQuestionCounts(base44, image.id, records.filter((pin) => pin.status === 'approved').length);
    const page = await base44.entities.Pin.filter({ image_id: image.id }, { sort: 'number', limit: 80 });
    return Response.json({ pins: page.items, approved });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
