import { createClientFromRequest } from '../lib/base44.ts';
import { markStation } from '../lib/stationMarking.ts';

// Marks a steeplechase / key-based paper on the server against StationKey records
// and stores it as a normal Attempt so it appears in Progress and Attempt review.
// Marking rules live in lib/stationMarking.ts, shared with practice checks.

export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const responses = Array.isArray(body.responses) ? body.responses : [];
    if (!responses.length) return Response.json({ error: 'No answers submitted' }, { status: 400 });
    if (responses.length > 60) return Response.json({ error: 'Too many answers in one submission' }, { status: 400 });

    const keyIds = [...new Set(responses.map((r: any) => String(r?.keyId || '')))]
      .filter((id) => /^[a-f0-9]{24}$/i.test(id));
    if (!keyIds.length) return Response.json({ error: 'No valid answers submitted' }, { status: 400 });

    const keyPage = await base44.asServiceRole.entities.StationKey.filter({ id: { $in: keyIds } }, { limit: 100 });
    const keys = Array.isArray(keyPage) ? keyPage : keyPage.items || [];
    const keyMap = new Map(keys.map((k: any) => [k.id, k]));

    const imageIds = [...new Set(keys.map((k: any) => k.image_id))];
    const imgPage = imageIds.length
      ? await base44.asServiceRole.entities.AnatomicalImage.filter({ id: { $in: imageIds } }, { limit: 100 })
      : { items: [] };
    const images = Array.isArray(imgPage) ? imgPage : imgPage.items || [];
    const titleOf = new Map(images.map((img: any) => [img.id, img.title]));

    const mode = ['practice', 'timed', 'exam'].includes(body.mode) ? body.mode : 'timed';
    const examTitle = String(body.examTitle || 'Steeplechase circuit').slice(0, 160);
    const startedAt = body.startedAt ? new Date(body.startedAt) : null;
    const submittedAt = new Date();
    const durationSeconds = startedAt && !Number.isNaN(startedAt.getTime())
      ? Math.max(0, Math.min(86400, Math.round((submittedAt.getTime() - startedAt.getTime()) / 1000)))
      : 0;

    let score = 0;
    let correct = 0;
    let partial = 0;
    let incorrect = 0;
    const regions = new Map<string, { region: string; correct: number; total: number }>();
    const answers: any[] = [];

    for (const response of responses) {
      const key: any = keyMap.get(String(response?.keyId || ''));
      if (!key) continue;
      const graded = markStation(String(response?.answer || ''), key);
      score += graded.score;
      if (graded.verdict === 'correct') correct += 1;
      else if (graded.verdict === 'partial') partial += 1;
      else incorrect += 1;
      const region = key.region || 'general';
      const bucket = regions.get(region) || { region, correct: 0, total: 0 };
      bucket.total += 1;
      if (graded.verdict === 'correct') bucket.correct += 1;
      regions.set(region, bucket);
      answers.push({
        student_id: user.id,
        exam_id: 'steeplechase',
        image_id: key.image_id,
        image_title: titleOf.get(key.image_id) || `Bassett ${key.bassett_no || ''}`,
        pin_id: key.id,
        pin_number: Number(key.number) || 0,
        region,
        prompt: `Name structure #${key.number}`,
        student_answer: String(response?.answer || '').slice(0, 400),
        correct_answer: graded.answer || key.structure,
        accepted_answers: key.accepted_answers || [],
        verdict: graded.verdict,
        marks_awarded: graded.score,
        max_marks: 1,
        explanation: `Key: Bassett Collection ${key.bassett_no || ''}, Stanford University (CC BY-SA 4.0).`,
      });
    }

    if (!answers.length) return Response.json({ error: 'Answers did not match any station' }, { status: 400 });
    const total = answers.length;
    const percentage = Math.round((score / total) * 1000) / 10;

    const attempt = await base44.asServiceRole.entities.Attempt.create({
      student_id: user.id,
      exam_id: 'steeplechase',
      exam_title: examTitle,
      mode,
      region: String(body.region || ''),
      started_at: startedAt && !Number.isNaN(startedAt.getTime()) ? startedAt.toISOString() : submittedAt.toISOString(),
      submitted_at: submittedAt.toISOString(),
      duration_seconds: durationSeconds,
      score,
      total_marks: total,
      percentage,
      correct_count: correct,
      partial_count: partial,
      incorrect_count: incorrect,
      question_count: total,
      region_stats: [...regions.values()],
    });

    await base44.asServiceRole.entities.AttemptAnswer.bulkCreate(answers.map((a) => ({ ...a, attempt_id: attempt.id })));

    return Response.json({
      attempt_id: attempt.id,
      percentage,
      score,
      total,
      results: answers.map((a) => ({ keyId: a.pin_id, verdict: a.verdict, score: a.marks_awarded, structure: a.correct_answer })),
    });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
}
