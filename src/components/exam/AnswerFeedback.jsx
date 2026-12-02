import { CheckCircle2, MinusCircle, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

const TONE = {
  correct: {
    icon: CheckCircle2,
    title: 'Correct',
    frame: 'border-emerald-500/40 bg-emerald-500/10',
    iconClass: 'text-emerald-600',
    titleClass: 'text-emerald-700',
  },
  partial: {
    icon: MinusCircle,
    title: 'Partially correct',
    frame: 'border-amber-500/40 bg-amber-500/10',
    iconClass: 'text-amber-600',
    titleClass: 'text-amber-700',
  },
  incorrect: {
    icon: XCircle,
    title: 'Not quite',
    frame: 'border-rose-500/40 bg-rose-500/10',
    iconClass: 'text-rose-600',
    titleClass: 'text-rose-700',
  },
};

export default function AnswerFeedback({ result, correctAnswer }) {
  if (!result) return null;
  const tone = TONE[result.verdict] || TONE.incorrect;
  const Icon = tone.icon;

  const sections = [
    { label: 'What it is', body: result.explanation },
    { label: 'How to recognise it', body: result.relationships },
    { label: 'Clinical relevance', body: result.clinical_relevance },
  ].filter((section) => section.body);

  return (
    <div className={cn('mt-3 rounded-lg border p-3', tone.frame)} role="status" aria-live="polite">
      <div className="flex items-center gap-2">
        <Icon className={cn('h-4 w-4 shrink-0', tone.iconClass)} />
        <p className={cn('text-[12.5px] font-semibold', tone.titleClass)}>{tone.title}</p>
        <span className="ml-auto font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">
          {result.marks}/{result.max_marks} mark{Number(result.max_marks) === 1 ? '' : 's'}
        </span>
      </div>

      {correctAnswer ? (
        <p className="mt-1.5 text-[13px] leading-snug">
          <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">Answer · </span>
          <span className="font-medium">{correctAnswer}</span>
        </p>
      ) : null}

      {sections.map((section) => (
        <div key={section.label} className="mt-2">
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">{section.label}</p>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-foreground/85">{section.body}</p>
        </div>
      ))}
    </div>
  );
}
