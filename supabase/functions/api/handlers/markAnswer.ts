import { createClientFromRequest } from '../lib/base44.ts';
import { gradeAnswer } from '../lib/marking.ts';

// Marks one practice answer with the same approved-key engine used for whole papers,
// and returns the teaching material the student needs after answering.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const pinId = String(body.pinId || '');
    if (!/^[a-f0-9]{24}$/i.test(pinId)) {
      return Response.json({ error: 'A valid question is required' }, { status: 400 });
    }

    const answer = String(body.answer || '').slice(0, 400);
    if (!answer.trim()) {
      return Response.json({ error: 'Write an identification before checking' }, { status: 400 });
    }

    const pin = await base44.entities.Pin.get(pinId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!pin || pin.status !== 'approved') {
      return Response.json({ error: 'This question is no longer available' }, { status: 404 });
    }

    const maxMarks = Number(pin.marks) > 0 ? Number(pin.marks) : 1;
    const graded = gradeAnswer(answer, pin.structure, pin.accepted_answers || [], maxMarks);

    return Response.json({
      verdict: graded.verdict,
      marks: graded.marks,
      max_marks: graded.max_marks,
      structure: pin.structure || '',
      number: Number(pin.number) || 0,
      category: pin.category || '',
      explanation: pin.explanation || '',
      relationships: pin.relationships || '',
      clinical_relevance: pin.clinical_relevance || '',
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
