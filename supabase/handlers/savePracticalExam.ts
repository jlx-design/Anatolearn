import { createClientFromRequest } from '../lib/base44.ts';
import { countApproved } from '../lib/examQuestions.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((error) => error.status === 401 ? null : Promise.reject(error));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    const body = await req.json().catch(() => ({}));
    const form = body.paper || {};
    const imageIds = Array.isArray(form.image_ids) ? [...new Set(form.image_ids)] : [];
    if (typeof form.title !== 'string' || !form.title.trim() || !imageIds.length || imageIds.length > 40 || imageIds.some((id) => !/^[a-f0-9]{24}$/i.test(id))) return Response.json({ error: 'Enter a title and select between 1 and 40 specimens.' }, { status: 400 });
    const [imagePage, ...approved] = await Promise.all([
      base44.entities.AnatomicalImage.filter({ id: { $in: imageIds } }, { limit: 40 }),
      ...imageIds.map((id) => countApproved(base44, id)),
    ]);
    const counts = new Map(imageIds.map((id, index) => [id, approved[index]]));
    if (imagePage.items.length !== imageIds.length) return Response.json({ error: 'A selected specimen no longer exists.' }, { status: 400 });
    const questionCount = imageIds.reduce((sum, id) => sum + (counts.get(id) || 0), 0);
    const status = form.status === 'draft' ? 'draft' : 'published';
    if (status === 'published' && imageIds.some((id) => !counts.get(id))) return Response.json({ error: 'Set and save at least one approved question for every selected specimen before publishing, or save this paper as a draft.' }, { status: 400 });
    if (questionCount > 80) return Response.json({ error: 'Use up to 80 approved questions per paper. Split these specimens into smaller papers.' }, { status: 400 });
    if (status === 'published' && imagePage.items.some((image) => image.status !== 'published')) return Response.json({ error: 'Publish the selected specimens before publishing this paper.' }, { status: 400 });
    const duration = Number(form.duration_minutes);
    const marks = Number(form.marks_per_question);
    if (!Number.isFinite(duration) || duration < 0 || duration > 1440 || !Number.isFinite(marks) || marks < 1 || marks > 100) return Response.json({ error: 'Enter a valid duration and marks per question.' }, { status: 400 });
    const payload = {
      title: form.title.trim().slice(0, 160), description: String(form.description || '').slice(0, 3000),
      region: String(form.region || '').slice(0, 60), mode: ['practice', 'timed', 'exam'].includes(form.mode) ? form.mode : 'practice',
      duration_minutes: duration, marks_per_question: marks, instructions: String(form.instructions || '').slice(0, 5000),
      image_ids: imageIds, question_count: questionCount, status,
    };
    let paper;
    if (body.id) {
      if (!/^[a-f0-9]{24}$/i.test(body.id)) return Response.json({ error: 'Invalid paper.' }, { status: 400 });
      const existing = await base44.entities.PracticalExam.get(body.id).catch((error) => error.status === 404 ? null : Promise.reject(error));
      if (!existing) return Response.json({ error: 'Paper not found.' }, { status: 404 });
      paper = await base44.entities.PracticalExam.update(body.id, payload);
    } else paper = await base44.entities.PracticalExam.create(payload);
    return Response.json({ paper });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
