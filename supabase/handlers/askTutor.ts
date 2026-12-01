import { createClientFromRequest } from '../lib/base44.ts';

const DAILY_LIMIT = 25;

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const question = typeof body.question === 'string' ? body.question.trim().slice(0, 1500) : '';
    if (!question) return Response.json({ error: 'A question is required' }, { status: 400 });

    // Daily allowance per student (administrators are not limited).
    const today = new Date().toISOString().slice(0, 10);
    const isAdmin = user.role === 'admin';
    let usage = null;
    if (!isAdmin) {
      const usagePage = await base44.asServiceRole.entities.TutorUsage.filter({ user_id: user.id, date: today }, { limit: 1 }).catch(() => ({ items: [] }));
      usage = (Array.isArray(usagePage) ? usagePage : usagePage.items || [])[0] || null;
      if (usage && (usage.count || 0) >= DAILY_LIMIT) {
        return Response.json({
          error: `You have used today's ${DAILY_LIMIT} tutor questions. Your allowance resets at midnight (GMT). Meanwhile, try a steeplechase circuit.`,
          code: 'daily_limit',
          remaining: 0,
        }, { status: 429 });
      }
    }

    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
    const region = typeof body.region === 'string' ? body.region.trim() : '';
    const imageUrl = typeof body.imageUrl === 'string' && /^https?:\/\//i.test(body.imageUrl) ? body.imageUrl : '';

    const notePage = await base44.entities.LectureNote.filter({ status: 'published' }, { limit: 8 }).catch(() => ({ items: [] }));
    const notes = Array.isArray(notePage) ? notePage : notePage.items || [];
    const referenceContext = notes
      .filter((note) => !region || note.region === region)
      .map((note) => `- ${note.title}${note.course ? ` (${note.course})` : ''}: ${note.reference_summary || note.description || 'No summary recorded.'}`)
      .join('\n')
      .slice(0, 4000);

    const transcript = history
      .filter((m) => m && typeof m.content === 'string' && ['user', 'assistant'].includes(m.role))
      .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.content.slice(0, 800)}`)
      .join('\n');

    const prompt = `You are the JLn Anatolearn anatomy tutor: a precise, senior clinical anatomist teaching medical, physiotherapy, nursing, dental and allied health students applied anatomy for practical examinations.

RULES
- Use internationally accepted anatomical terminology (Terminologia Anatomica).
- Be rigorous and specific: origins, insertions, actions, innervation, course, relations, boundaries and clinical significance where the question calls for them.
- Structure longer answers with short headed blocks or tight bullet points. Never pad with filler or flattery.
- If a structure, variant or fact is uncertain or variable, say so plainly. Never invent an anatomical fact, a reference, or a structure you cannot justify.
- When the student gives a wrong answer, correct it directly, explain why it is wrong, then give the right answer and one way to remember it.
- Keep the answer focused on the question; do not produce essays.
- If an image is attached, describe only what is genuinely visible, and say when the image is insufficient to identify something.

${region ? `CURRENT REGION OF STUDY: ${region}` : ''}
${referenceContext ? `APPROVED COURSE NOTES ON FILE (refer to these where relevant, do not contradict them):\n${referenceContext}` : 'No approved course notes are on file for this topic; rely on standard anatomy and state your assumptions.'}
${transcript ? `CONVERSATION SO FAR:\n${transcript}` : ''}

STUDENT QUESTION: ${question}`;

    let answer;
    try {
      answer = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt,
        ...(imageUrl ? { file_urls: [imageUrl] } : {}),
      });
    } catch (llmError) {
      return Response.json({
        error: 'The tutor is resting right now (its daily AI allowance may be used up). Please try again later — your steeplechase and exams still work.',
        code: 'unavailable',
      }, { status: 503 });
    }

    let remaining = null;
    if (!isAdmin) {
      if (usage) await base44.asServiceRole.entities.TutorUsage.update(usage.id, { count: (usage.count || 0) + 1 }).catch(() => {});
      else await base44.asServiceRole.entities.TutorUsage.create({ user_id: user.id, date: today, count: 1 }).catch(() => {});
      remaining = DAILY_LIMIT - ((usage?.count || 0) + 1);
    }

    return Response.json({ answer: typeof answer === 'string' ? answer : String(answer || ''), remaining });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
