import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, CircleSlash, MinusCircle, RotateCcw } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { modeName, regionName } from '@/lib/anatomy';
import { formatDate, formatDuration } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

const VERDICT = {
  correct: { label: 'Correct', className: 'border-primary/30 bg-accent text-accent-foreground', icon: CheckCircle2 },
  partial: { label: 'Partially correct', className: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400', icon: MinusCircle },
  incorrect: { label: 'Incorrect', className: 'border-destructive/30 bg-destructive/10 text-destructive', icon: CircleSlash },
};

export default function AttemptReview() {
  const { attemptId } = useParams();
  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const record = await base44.entities.Attempt.get(attemptId);
        const { items } = await base44.entities.AttemptAnswer.filter({ attempt_id: attemptId }, { sort: 'pin_number', limit: 100 });
        if (!active) return;
        setAttempt(record);
        setAnswers(items || []);
      } catch {
        if (active) setMissing(true);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [attemptId]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (missing || !attempt) {
    return (
      <div className="py-20 text-center">
        <p className="eyebrow">Not found</p>
        <h1 className="mt-2 text-xl font-semibold">This result is not available</h1>
        <Button asChild variant="outline" className="mt-6"><Link to="/progress">Back to my progress</Link></Button>
      </div>
    );
  }

  const percentage = Math.round(attempt.percentage || 0);
  const retakePath = attempt.exam_id?.startsWith('practice:')
    ? `/practice/${attempt.exam_id.replace('practice:', '')}`
    : attempt.exam_id ? `/exam/${attempt.exam_id}` : '/exams';

  return (
    <div>
      <button
        type="button"
        onClick={() => window.history.back()}
        className="mb-4 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" /> Back
      </button>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="grid gap-6 p-5 sm:grid-cols-[auto_1fr] sm:items-center sm:p-6">
          <div className="flex items-center gap-5">
            <div className="relative grid h-24 w-24 place-items-center rounded-full border border-border bg-secondary">
              <div className="text-center">
                <p className="font-heading text-[26px] font-semibold leading-none tabular-nums">{percentage}%</p>
                <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">score</p>
              </div>
            </div>
            <div className="sm:hidden">
              <p className="eyebrow">{modeName(attempt.mode)} · {formatDate(attempt.submitted_at)}</p>
              <h1 className="mt-1 text-[17px] font-semibold leading-snug">{attempt.exam_title}</h1>
            </div>
          </div>
          <div className="min-w-0">
            <div className="hidden sm:block">
              <p className="eyebrow">{modeName(attempt.mode)} · {regionName(attempt.region)} · {formatDate(attempt.submitted_at)}</p>
              <h1 className="mt-1 text-[21px] font-semibold tracking-[-0.02em]">{attempt.exam_title}</h1>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge variant="outline" className="font-mono text-[9.5px] uppercase tracking-[0.12em]">
                {attempt.score} / {attempt.total_marks} marks
              </Badge>
              <Badge variant="outline" className="font-mono text-[9.5px] uppercase tracking-[0.12em]">
                {attempt.correct_count || 0} correct
              </Badge>
              <Badge variant="outline" className="font-mono text-[9.5px] uppercase tracking-[0.12em]">
                {attempt.partial_count || 0} partial
              </Badge>
              <Badge variant="outline" className="font-mono text-[9.5px] uppercase tracking-[0.12em]">
                {attempt.incorrect_count || 0} incorrect
              </Badge>
              {attempt.duration_seconds ? (
                <Badge variant="outline" className="font-mono text-[9.5px] uppercase tracking-[0.12em]">
                  {formatDuration(attempt.duration_seconds)}
                </Badge>
              ) : null}
            </div>
          </div>
        </div>

        {attempt.region_stats?.length ? (
          <div className="grid grid-cols-2 gap-px border-t border-border bg-border sm:grid-cols-4">
            {attempt.region_stats.map((stat) => (
              <div key={stat.region} className="bg-card p-3.5">
                <p className="eyebrow truncate">{regionName(stat.region)}</p>
                <p className="mt-1 font-mono text-[12.5px] tabular-nums">
                  {stat.correct}/{stat.total} <span className="text-muted-foreground">identified</span>
                </p>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[16px] font-semibold tracking-tight">Question-by-question marking</h2>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm" className="h-8 gap-1.5">
            <Link to={retakePath}><RotateCcw className="h-3.5 w-3.5" /> Retake</Link>
          </Button>
          <Button asChild variant="ghost" size="sm" className="h-8">
            <Link to="/progress">Progress</Link>
          </Button>
        </div>
      </div>

      <div className="mt-3 space-y-3">
        {answers.map((answer) => {
          const verdict = VERDICT[answer.verdict] || VERDICT.incorrect;
          const Icon = verdict.icon;
          return (
            <div key={answer.id} className="rounded-lg border border-border bg-card">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-4">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border font-mono text-[10px]">
                    {answer.pin_number}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium leading-snug">{answer.prompt}</p>
                    <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                      {answer.image_title || regionName(answer.region)}
                    </p>
                  </div>
                </div>
                <span className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 font-mono text-[9px] uppercase tracking-[0.12em] ${verdict.className}`}>
                  <Icon className="h-3 w-3" /> {verdict.label}
                </span>
              </div>

              <div className="grid gap-4 p-4 sm:grid-cols-2">
                <div>
                  <p className="eyebrow mb-1">Your answer</p>
                  <p className={`text-[13px] leading-relaxed ${answer.student_answer ? '' : 'italic text-muted-foreground'}`}>
                    {answer.student_answer || 'No answer given'}
                  </p>
                </div>
                <div>
                  <p className="eyebrow mb-1">Approved answer</p>
                  <p className="text-[13px] font-medium leading-relaxed">{answer.correct_answer}</p>
                  {answer.accepted_answers?.length ? (
                    <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                      Also accepted: {answer.accepted_answers.join(' · ')}
                    </p>
                  ) : null}
                </div>
              </div>

              {answer.explanation ? (
                <div className="border-t border-border bg-secondary/40 p-4">
                  <p className="eyebrow mb-1.5">Explanation</p>
                  <div className="space-y-2 text-[12.5px] leading-relaxed text-foreground/90">
                    {answer.explanation.split('\n\n').filter(Boolean).map((block, index) => (
                      <p key={index}>{block}</p>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="flex items-center justify-between border-t border-border px-4 py-2.5">
                <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">
                  {answer.marks_awarded} / {answer.max_marks} marks
                </span>
                <Link to={`/library/${answer.image_id}`} className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-primary hover:underline">
                  Study this specimen
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
