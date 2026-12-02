import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, FileCheck2, Loader2, RotateCcw, Share2, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { appUrl } from '@/api/supabaseClient';
import { regionName } from '@/lib/anatomy';
import { Button } from '@/components/ui/button';
import { toVerdict, VERDICT_LABEL, VERDICT_STYLE } from '@/pages/steeplechase/verdicts';

/* ------------------------------------------------------------------ */
/* Results                                                             */
/* ------------------------------------------------------------------ */

export default function Results({ responses, total, images, title, mode, region, startedAt, onRestart, onRetry }) {
  const navigate = useNavigate();
  const [save, setSave] = useState({ state: 'saving', id: null, results: null, error: '' });
  const [attempt, setAttempt] = useState(0);

  // The server marks every answer against the key and stores the attempt on the student's record.
  useEffect(() => {
    if (!responses.length) {
      setSave({ state: 'skipped', id: null, results: [], error: '' });
      return undefined;
    }
    let active = true;
    setSave((prev) => ({ ...prev, state: 'saving', error: '' }));
    base44.functions
      .invoke('submitStationAttempt', {
        examTitle: title,
        mode,
        region,
        startedAt,
        responses: responses.map((r) => ({ keyId: r.key.id, answer: r.answer || '' })),
      })
      .then((res) => {
        if (!active) return;
        const data = res?.data || {};
        if (!data.attempt_id) throw new Error(data.error || 'Could not mark this circuit');
        setSave({ state: 'saved', id: data.attempt_id, results: data.results || [], error: '' });
        if (mode === 'exam') navigate(`/attempt/${data.attempt_id}`);
      })
      .catch((err) => active && setSave({ state: 'failed', id: null, results: null, error: err?.message || '' }));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  const rows = useMemo(() => {
    const byKey = new Map((save.results || []).map((r) => [r.keyId, r]));
    return responses.map((r) => {
      const marked = byKey.get(r.key.id);
      return {
        ...r,
        verdict: marked ? toVerdict(marked.verdict, r.answer) : null,
        score: marked ? marked.score || 0 : 0,
        structure: marked?.structure || '',
      };
    });
  }, [responses, save.results]);

  const score = rows.reduce((sum, r) => sum + r.score, 0);
  const pct = total ? Math.round((score / total) * 100) : 0;

  const byRegion = useMemo(() => {
    const map = {};
    rows.forEach((r) => {
      const id = r.key.region;
      map[id] = map[id] || { score: 0, total: 0 };
      map[id].score += r.score;
      map[id].total += 1;
    });
    return Object.entries(map).sort((a, b) => a[1].score / a[1].total - b[1].score / b[1].total);
  }, [rows]);

  const share = async () => {
    const text = `I scored ${pct}% on the "${title}" anatomy spotter on JLn Anatolearn. Think you can beat it?`;
    const url = appUrl('/welcome');
    try {
      if (navigator.share) {
        await navigator.share({ title: 'JLn Anatolearn', text, url });
        return;
      }
    } catch {
      return;
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, '_blank', 'noopener');
  };

  if (save.state === 'saving' || (save.state === 'saved' && mode === 'exam')) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
        <p className="text-[13.5px] text-muted-foreground">Marking your answers against the key…</p>
      </div>
    );
  }

  if (save.state === 'failed') {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <p className="eyebrow">{title}</p>
        <h1 className="mt-2 text-[22px] font-semibold">We couldn't mark this circuit</h1>
        <p className="mt-2 text-[13px] text-muted-foreground">
          Your answers are still here. Check your connection and try again.{save.error ? ` (${save.error})` : ''}
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Button onClick={() => setAttempt((n) => n + 1)}>Try marking again</Button>
          <Button variant="outline" onClick={onRestart}>Start over</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <p className="eyebrow">{title} · complete</p>
      <div className="mt-2 flex flex-wrap items-end gap-x-6 gap-y-2">
        <h1 className="text-[44px] font-semibold leading-none tracking-[-0.03em]">{pct}%</h1>
        <p className="pb-1 text-[13.5px] text-muted-foreground">
          {score % 1 ? score.toFixed(1) : score} / {total} marks · {rows.filter((r) => r.verdict === 'correct').length} exact ·{' '}
          {rows.filter((r) => r.verdict === 'spelling').length} spelling
        </p>
      </div>

      {byRegion.length > 1 ? (
        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          {byRegion.map(([id, v]) => (
            <div key={id} className="rounded-lg border border-border p-3">
              <div className="flex items-center justify-between text-[12.5px]">
                <span>{regionName(id)}</span>
                <span className="font-mono tabular-nums">{Math.round((v.score / v.total) * 100)}%</span>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-secondary">
                <div className="h-full bg-primary" style={{ width: `${(v.score / v.total) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {save.state === 'saved' ? (
        <p className="mt-3 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          <FileCheck2 className="h-3 w-3 text-primary" /> Saved to your progress
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-2">
        <Button onClick={onRetry} className="gap-2">
          <RotateCcw className="h-4 w-4" /> Try again
        </Button>
        {save.id ? (
          <Button asChild variant="outline">
            <Link to={`/attempt/${save.id}`}>Full marked review</Link>
          </Button>
        ) : null}
        <Button variant="outline" className="gap-2" onClick={share}>
          <Share2 className="h-4 w-4" /> Challenge a friend
        </Button>
        <Button variant="ghost" onClick={onRestart}>
          Change settings
        </Button>
      </div>

      <div className="mt-8 divide-y divide-border rounded-xl border border-border">
        {rows.map((r, i) => {
          const img = images[r.key.image_id];
          const verdict = r.verdict || 'blank';
          return (
            <div key={`${r.key.id}-${i}`} className="flex gap-3 p-3.5">
              {img ? (
                <Link to={`/library/${img.id}`} className="shrink-0">
                  <img src={img.file_url} alt="" className="h-14 w-14 rounded object-cover" />
                </Link>
              ) : null}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  {verdict === 'correct' ? (
                    <Check className={`h-3.5 w-3.5 ${VERDICT_STYLE.correct}`} />
                  ) : (
                    <X className={`h-3.5 w-3.5 ${VERDICT_STYLE[verdict]}`} />
                  )}
                  <span className={`font-mono text-[9.5px] uppercase tracking-[0.12em] ${VERDICT_STYLE[verdict]}`}>
                    Station {i + 1} · #{r.key.number} · {VERDICT_LABEL[verdict]}
                  </span>
                </div>
                <p className="mt-1 text-[13.5px] font-medium">{r.structure}</p>
                {verdict !== 'correct' ? (
                  <p className="text-[12px] text-muted-foreground">You wrote: {r.answer ? `“${r.answer}”` : '—'}</p>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
