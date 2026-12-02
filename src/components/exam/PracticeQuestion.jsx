import { useState } from 'react';
import { ArrowRight, Lightbulb, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AnswerFeedback from '@/components/exam/AnswerFeedback';

export default function PracticeQuestion({
  pin,
  value,
  onChange,
  feedback,
  checking,
  onCheck,
  onRetry,
  onNext,
  isLast,
  active,
  onFocusQuestion,
}) {
  const [hintOpen, setHintOpen] = useState(false);

  return (
    <div
      id={`pin-${pin.id}`}
      onClick={onFocusQuestion}
      className={`p-4 transition-colors ${active ? 'bg-secondary/60' : ''}`}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-destructive font-mono text-[10px] text-destructive-foreground">
          {pin.number}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium leading-snug">{pin.prompt || 'Identify the structure indicated.'}</p>

          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <Input
              value={value}
              onChange={(event) => onChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !feedback) onCheck();
              }}
              placeholder="Type the anatomical name"
              className="h-9 text-[13px]"
              autoComplete="off"
              disabled={Boolean(feedback)}
            />
            {!feedback ? (
              <Button
                size="sm"
                className="h-9 shrink-0"
                onClick={onCheck}
                disabled={checking || !String(value || '').trim()}
              >
                {checking ? 'Checking…' : 'Check answer'}
              </Button>
            ) : null}
          </div>

          {!feedback ? (
            <button
              type="button"
              onClick={() => setHintOpen((current) => !current)}
              className="mt-2 inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground hover:text-foreground"
            >
              <Lightbulb className="h-3 w-3" /> {hintOpen ? 'Hide hint' : 'Reveal hint'}
            </button>
          ) : null}

          {hintOpen && !feedback ? (
            <p className="mt-1.5 rounded-md border border-border bg-card px-2.5 py-2 text-[12px] leading-relaxed text-muted-foreground">
              {pin.category
                ? `This point is marked on the ${String(pin.category).toLowerCase()} — look at its immediate relations.`
                : 'Look at the structures immediately above and below the point.'}
            </p>
          ) : null}

          <AnswerFeedback result={feedback} correctAnswer={feedback?.structure} />

          {feedback ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {feedback.verdict === 'correct' ? null : (
                <Button variant="outline" size="sm" className="h-8 gap-1.5" onClick={onRetry}>
                  <RotateCcw className="h-3.5 w-3.5" /> Try again
                </Button>
              )}
              <Button variant="ghost" size="sm" className="h-8 gap-1.5" onClick={onNext}>
                {isLast ? 'Back to the top' : 'Next question'} <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
