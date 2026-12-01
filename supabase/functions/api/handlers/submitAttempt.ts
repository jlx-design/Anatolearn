import { createClientFromRequest } from '../lib/base44.ts';
import { gradeAnswer } from '../lib/marking.ts';

const regionKey = (value) => (value ? String(value) : 'general');

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const responses = Array.isArray(body.responses) ? body.responses : [];
    if (!responses.length) return Response.json({ error: 'No answers submitted' }, { status: 400 });
    if (responses.length > 80) return Response.json({ error: 'Too many answers in one submission' }, { status: 400 });

    const pinIds = [...new Set(responses.map((r) => r?.pinId).filter(Boolean))]
      .map((id) => String(id))
      .filter((id) => /^[a-f0-9]{24}$/i.test(id))
      .slice(0, 80);
    if (!pinIds.length) return Response.json({ error: 'No valid answers submitted' }, { status: 400 });

    const pinPage = await base44.entities.Pin.filter({ id: { $in: pinIds } }, { limit: 100 });
    const pins = Array.isArray(pinPage) ? pinPage : pinPage.items || [];
    const pinMap = new Map(pins.map((pin) => [pin.id, pin]));

    const examTitle = String(body.examTitle || 'Practical exercise').slice(0, 160);
    const examId = String(body.examId || '');
    const mode = ['practice', 'timed', 'exam'].includes(body.mode) ? body.mode : 'practice';
    const fallbackMarks = Number(body.marksPerQuestion) > 0 ? Number(body.marksPerQuestion) : 1;

    const startedAt = body.startedAt ? new Date(body.startedAt) : null;
    const submittedAt = new Date();
    let durationSeconds = 0;
    if (startedAt && !Number.isNaN(startedAt.getTime())) {
      durationSeconds = Math.max(0, Math.min(86400, Math.round((submittedAt - startedAt) / 1000)));
    }

    const answers = [];
    let score = 0;
    let totalMarks = 0;
    let correctCount = 0;
    let partialCount = 0;
    let incorrectCount = 0;
    const regions = new Map();

    for (const response of responses) {
      const pin = pinMap.get(String(response?.pinId || ''));
      if (!pin) continue;

      const maxMarks = Number(pin.marks) > 0 ? Number(pin.marks) : fallbackMarks;
      const graded = gradeAnswer(response?.answer || '', pin.structure, pin.accepted_answers || [], maxMarks);
      const region = pin.region || body.region || 'General';

      score += graded.marks;
      totalMarks += maxMarks;
      if (graded.verdict === 'correct') correctCount += 1;
      else if (graded.verdict === 'partial') partialCount += 1;
      else incorrectCount += 1;

      const bucket = regions.get(regionKey(region)) || { region, correct: 0, total: 0 };
      bucket.total += 1;
      if (graded.verdict === 'correct') bucket.correct += 1;
      regions.set(regionKey(region), bucket);

      answers.push({
        student_id: user.id,
        exam_id: examId,
        image_id: pin.image_id || '',
        image_title: pin.image_title || '',
        pin_id: pin.id,
        pin_number: Number(pin.number) || 0,
        region,
        prompt: pin.prompt || 'Identify the structure indicated.',
        student_answer: String(response?.answer || '').slice(0, 400),
        correct_answer: pin.structure || '',
        accepted_answers: pin.accepted_answers || [],
        verdict: graded.verdict,
        marks_awarded: graded.marks,
        max_marks: maxMarks,
        explanation: [pin.explanation, pin.relationships, pin.clinical_relevance]
          .filter(Boolean)
          .join('\n\n'),
      });
    }

    if (!answers.length) return Response.json({ error: 'Answers did not match any question' }, { status: 400 });

    const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 1000) / 10 : 0;

    const attempt = await base44.asServiceRole.entities.Attempt.create({
      student_id: user.id,
      exam_id: examId,
      exam_title: examTitle,
      mode,
      region: String(body.region || ''),
      started_at: startedAt && !Number.isNaN(startedAt.getTime()) ? startedAt.toISOString() : submittedAt.toISOString(),
      submitted_at: submittedAt.toISOString(),
      duration_seconds: durationSeconds,
      score: Math.round(score * 100) / 100,
      total_marks: Math.round(totalMarks * 100) / 100,
      percentage,
      correct_count: correctCount,
      partial_count: partialCount,
      incorrect_count: incorrectCount,
      question_count: answers.length,
      region_stats: [...regions.values()],
    });

    await base44.asServiceRole.entities.AttemptAnswer.bulkCreate(
      answers.map((answer) => ({ ...answer, attempt_id: attempt.id })),
    );

    return Response.json({
      attempt_id: attempt.id,
      score: attempt.score,
      total_marks: attempt.total_marks,
      percentage,
      correct_count: correctCount,
      partial_count: partialCount,
      incorrect_count: incorrectCount,
      question_count: answers.length,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
