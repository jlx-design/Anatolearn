import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Clock, Flag, Image as ImageIcon, Layers, Loader2, SkipForward } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { regionName } from '@/lib/anatomy';
import { Button } from '@/components/ui/button';
import AnatomyViewer from '@/components/anatomy/AnatomyViewer';
import { fitStyle, hiResCandidates, useBestSrc } from '@/pages/steeplechase/stationImage';
import { toVerdict, VERDICT_LABEL, VERDICT_STYLE } from '@/pages/steeplechase/verdicts';

/* ------------------------------------------------------------------ */
/* One station                                                         */
/* ------------------------------------------------------------------ */

export default function Station({ stationKey, image, position, total, seconds, reveal = false, heading = '', onSubmit, onQuit }) {
  const [answer, setAnswer] = useState('');
  const [left, setLeft] = useState(seconds);
  const [view, setView] = useState(() => {
    if (!image?.labelled_file_url) return 'photo';
    const wide = typeof window !== 'undefined' && window.matchMedia?.('(min-width: 1024px)').matches;
    return wide ? 'both' : 'key';
  });
  const [result, setResult] = useState(null);
  const answerRef = useRef(answer);
  const submitted = useRef(false);
  const inputRef = useRef(null);

  answerRef.current = answer;

  const finish = useCallback(
    (timeUsed) => {
      if (submitted.current) return;
      submitted.current = true;
      onSubmit(answerRef.current, timeUsed);
    },
    [onSubmit],
  );

  const [checking, setChecking] = useState(false);

  const reveal_ = useCallback(async () => {
    setChecking(true);
    try {
      const res = await base44.functions.invoke('checkStation', { keyId: stationKey.id, answer: answerRef.current });
      const d = res?.data || {};
      setResult({ verdict: toVerdict(d.verdict, answerRef.current), structure: d.structure || '' });
    } catch {
      setResult({ verdict: 'error', structure: '' });
    } finally {
      setChecking(false);
    }
  }, [stationKey.id]);

  const submit = useCallback(() => {
    if (reveal && !result) {
      if (!checking) reveal_();
      return;
    }
    finish(seconds - left);
  }, [reveal, result, checking, reveal_, finish, seconds, left]);

  useEffect(() => {
    // On phones the keyboard would cover the pictures, so only autofocus on wide screens.
    if (window.matchMedia?.('(min-width: 1024px)').matches) inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (result || checking) return undefined; // paused while feedback is showing
    if (left <= 0) {
      if (reveal) reveal_();
      else finish(seconds);
      return undefined;
    }
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left, result, checking, reveal, reveal_, finish, seconds]);

  const pct = (left / seconds) * 100;
  const urgent = left <= 10;
  const hasKey = Boolean(image?.labelled_file_url);
  const candidates = hiResCandidates(image);
  const { src: keySrc, ratio: keyRatio } = useBestSrc(candidates.key);
  const { src: photoSrc, ratio: photoRatio } = useBestSrc(candidates.photo);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow truncate">
            {heading ? `${heading} · ` : ''}Station {position} of {total} · {regionName(stationKey.region)}
          </p>
          <h1 className="mt-1 text-[20px] font-semibold tracking-[-0.01em]">
            Name structure{' '}
            <span className="ml-1 inline-grid h-9 min-w-9 place-items-center rounded-full bg-primary px-2 align-middle font-mono text-[17px] text-primary-foreground">
              {stationKey.number}
            </span>
          </h1>
        </div>
        <div className={`flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[13px] tabular-nums ${urgent ? 'border-destructive text-destructive' : 'border-border'}`}>
          <Clock className="h-3.5 w-3.5" />
          {String(Math.floor(left / 60)).padStart(1, '0')}:{String(left % 60).padStart(2, '0')}
        </div>
      </div>

      <div className="mb-4 h-1 w-full overflow-hidden rounded-full bg-secondary">
        <div className={`h-full transition-[width] duration-1000 ease-linear ${urgent ? 'bg-destructive' : 'bg-primary'}`} style={{ width: `${pct}%` }} />
      </div>

      {hasKey ? (
        <div className="mb-3 flex gap-1.5">
          {[
            ['key', 'Numbered key', Flag],
            ['photo', 'Specimen', ImageIcon],
            ['both', 'Both', Layers],
          ].map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11.5px] ${view === id ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:bg-secondary'}`}
            >
              <Icon className="h-3 w-3" /> {label}
            </button>
          ))}
        </div>
      ) : null}

      <div className={`grid gap-3 ${view === 'both' ? 'lg:grid-cols-2' : ''}`}>
        {hasKey && view !== 'photo' ? (
          <div className="mx-auto w-full" style={fitStyle(keyRatio)}>
            <AnatomyViewer key={`k-${keySrc}`} src={keySrc} alt="Numbered key for this specimen" showPins={false} className="bg-white" />
            <p className="mt-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
              Numbered key · find <span className="font-semibold text-primary">#{stationKey.number}</span> · pinch or use + to zoom
            </p>
          </div>
        ) : null}
        {view !== 'key' ? (
          <div className="mx-auto w-full" style={fitStyle(photoRatio)}>
            <AnatomyViewer key={`p-${photoSrc}`} src={photoSrc} alt="Cadaveric specimen" showPins={false} />
            <p className="mt-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
              Specimen · drag to pan · ⤢ for full screen
            </p>
          </div>
        ) : null}
      </div>

      {result ? (
        <div className={`mt-4 rounded-lg border p-4 ${result.verdict === 'correct' ? 'border-emerald-500/40 bg-emerald-500/5' : result.verdict === 'spelling' ? 'border-amber-500/40 bg-amber-500/5' : 'border-destructive/40 bg-destructive/5'}`}>
          <p className={`font-mono text-[10px] uppercase tracking-[0.14em] ${VERDICT_STYLE[result.verdict] || ''}`}>{VERDICT_LABEL[result.verdict] || 'Not checked'}</p>
          <p className="mt-1 text-[15px] font-semibold">
            {result.verdict === 'error' ? 'Could not check this answer — carry on, it will still be marked at the end.' : `#${stationKey.number} · ${result.structure}`}
          </p>
          {result.verdict !== 'correct' && result.verdict !== 'error' ? (
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">You wrote: {answer ? `“${answer}”` : '—'}</p>
          ) : null}
          <Button autoFocus className="mt-3 h-10 gap-2" onClick={() => finish(seconds - left)}>
            {position === total ? 'See my results' : 'Next structure'} <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <form
          className="mt-4 flex flex-col gap-2 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <input
            ref={inputRef}
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            placeholder={`Structure #${stationKey.number}`}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="h-11 flex-1 rounded-md border border-input bg-background px-3.5 text-[14px] outline-none focus:ring-2 focus:ring-ring"
          />
          <div className="flex gap-2">
            <Button type="submit" disabled={checking} className="h-11 flex-1 gap-2 sm:flex-none">
              {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {reveal ? (checking ? 'Checking' : 'Check') : 'Next'} {checking ? null : <ArrowRight className="h-4 w-4" />}
            </Button>
            <Button type="button" variant="outline" className="h-11 gap-1.5" onClick={() => { setAnswer(''); answerRef.current = ''; submit(); }}>
              <SkipForward className="h-4 w-4" /> {reveal ? "Don't know" : 'Pass'}
            </Button>
          </div>
        </form>
      )}

      <div className="mt-4 flex items-center justify-between">
        <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
          Bassett {stationKey.bassett_no} · Stanford · CC BY-SA 4.0
        </p>
        <button type="button" onClick={onQuit} className="text-[11.5px] text-muted-foreground underline-offset-2 hover:underline">
          End circuit early
        </button>
      </div>
    </div>
  );
}
