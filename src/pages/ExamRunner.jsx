import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, Clock, Send } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { modeName, regionName } from '@/lib/anatomy';
import { formatClock } from '@/lib/format';
import AnatomyViewer from '@/components/anatomy/AnatomyViewer';
import PracticeQuestion from '@/components/exam/PracticeQuestion';
import EmptyState from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function ExamRunner() {
  const { examId, imageId } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [answers, setAnswers] = useState({});
  const [stationIndex, setStationIndex] = useState(0);
  const [activePinId, setActivePinId] = useState(null);
  const [remaining, setRemaining] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({});
  const [checkingId, setCheckingId] = useState(null);
  const [drafts, setDrafts] = useState({});

  const submittedRef = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const startedAtRef = useRef(new Date().toISOString());

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        // Key-marked papers (steeplechase retakes) live on the steeplechase page.
        if (examId && !/^[a-f0-9]{24}$/i.test(examId)) {
          navigate('/exams', { replace: true });
          return;
        }
        let next = null;
        if (imageId) {
          const image = await base44.entities.AnatomicalImage.get(imageId);
          const { items } = await base44.entities.Pin.filter({ image_id: imageId, status: 'approved' }, { sort: 'number', limit: 60 });
          if (!items?.length) {
            // No pins on this specimen: practise it against its numbered key instead.
            if (active) navigate(`/steeplechase?image=${imageId}`, { replace: true });
            return;
          }
          next = {
            id: `practice:${imageId}`,
            examId: `practice:${imageId}`,
            title: image.title,
            mode: 'practice',
            duration: 0,
            marksPerQuestion: 1,
            region: image.region,
            stations: [{ image, pins: items }],
          };
        } else if (examId) {
          const exam = await base44.entities.PracticalExam.get(examId);
          const imageIds = exam.image_ids || [];
          const { items: images } = await base44.entities.AnatomicalImage.filter({ id: { $in: imageIds } }, { limit: 40 });
          const ordered = imageIds.map((id) => images.find((image) => image.id === id)).filter(Boolean);
          let pins = [];
          if (ordered.length) {
            const pinPage = await base44.entities.Pin.filter(
              { image_id: { $in: ordered.map((image) => image.id) }, status: 'approved' },
              { limit: 300 },
            );
            pins = pinPage.items || [];
          }
          const stations = ordered
            .map((image) => ({
              image,
              pins: pins.filter((pin) => pin.image_id === image.id).sort((a, b) => (a.number || 0) - (b.number || 0)),
            }))
            .filter((station) => station.pins.length);
          if (!stations.length) {
            if (active) setMissing(true);
          } else {
            next = {
              id: exam.id,
              examId: exam.id,
              title: exam.title,
              mode: exam.mode || 'practice',
              duration: exam.duration_minutes || 0,
              marksPerQuestion: exam.marks_per_question || 1,
              region: exam.region || '',
              instructions: exam.instructions || '',
              stations,
            };
          }
        }
        if (!active) return;
        setSession(next);
        setLoading(false);
      } catch {
        if (active) {
          setMissing(true);
          setLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [examId, imageId]);

  const allPins = useMemo(
    () => (session ? session.stations.flatMap((station) => station.pins) : []),
    [session],
  );
  const answeredCount = allPins.filter((pin) => (answers[pin.id] || '').trim()).length;

  const doSubmit = async () => {
    const current = sessionRef.current;
    if (!current || submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    setError('');
    const responses = current.stations.flatMap((station) =>
      station.pins.map((pin) => ({ pinId: pin.id, answer: (answersRef.current[pin.id] || '').trim() })),
    );
    try {
      const response = await base44.functions.invoke('submitAttempt', {
        examId: current.examId || '',
        examTitle: current.title,
        mode: current.mode,
        region: current.region,
        marksPerQuestion: current.marksPerQuestion,
        startedAt: startedAtRef.current,
        responses,
      });
      if (!response?.data?.attempt_id) throw new Error(response?.data?.error || 'Submission failed');
      navigate(`/attempt/${response.data.attempt_id}`);
    } catch (submitError) {
      submittedRef.current = false;
      setSubmitting(false);
      setError(submitError?.response?.data?.error || submitError.message || 'Could not submit the paper.');
    }
  };

  const checkAnswer = async (pin) => {
    const value = (answersRef.current[pin.id] || '').trim();
    if (!value || checkingId) return;
    setCheckingId(pin.id);
    setActivePinId(pin.id);
    setError('');
    try {
      const { data } = await base44.functions.invoke('markAnswer', { pinId: pin.id, answer: value });
      if (!data || data.error) throw new Error(data?.error || 'Could not check that answer');
      setFeedback((prev) => ({ ...prev, [pin.id]: data }));
    } catch (checkError) {
      setError(checkError?.response?.data?.error || checkError.message || 'Could not check that answer.');
    } finally {
      setCheckingId(null);
    }
  };

  const clearFeedback = (pinId) =>
    setFeedback((prev) => {
      if (!prev[pinId]) return prev;
      const next = { ...prev };
      delete next[pinId];
      return next;
    });

  useEffect(() => {
    if (!session || !session.duration) return undefined;
    setRemaining(session.duration * 60);
    const end = Date.now() + session.duration * 60 * 1000;
    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.round((end - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) {
        window.clearInterval(timer);
        doSubmit();
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-primary" />
      </div>
    );
  }

  if (missing || !session) {
    return (
      <div className="py-16">
        <EmptyState
          icon={AlertTriangle}
          title="This paper isn't ready yet"
          description="Its specimens have no approved identification points, or it is no longer published. The ready-made papers on the Examinations page work now."
          action={<Button asChild variant="outline"><Link to="/exams">Go to Examinations</Link></Button>}
        />
      </div>
    );
  }

  const station = session.stations[stationIndex] || session.stations[0];
  const total = allPins.length;
  const isPractice = session.mode === 'practice';

  return (
    <div>
      <div className="sticky top-14 z-20 -mx-4 mb-5 border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Button asChild variant="ghost" size="icon" className="h-8 w-8 shrink-0">
              <Link to={imageId ? '/lab' : '/exams'} aria-label="Leave paper"><ArrowLeft className="h-4 w-4" /></Link>
            </Button>
            <div className="min-w-0">
              <p className="eyebrow">{modeName(session.mode)} · {regionName(session.region)}</p>
              <h1 className="truncate text-[15px] font-semibold leading-tight">{session.title}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {remaining != null ? (
              <div className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-[12px] tabular-nums ${
                remaining < 60 ? 'border-destructive/40 bg-destructive/10 text-destructive' : 'border-border bg-card'
              }`}>
                <Clock className="h-3.5 w-3.5" />
                {formatClock(remaining)}
              </div>
            ) : null}
            <div className="hidden items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1.5 sm:flex">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Answered</span>
              <span className="font-mono text-[12px] tabular-nums">{answeredCount}/{total}</span>
            </div>
            <Button size="sm" className="h-9 gap-1.5" onClick={() => setConfirmOpen(true)} disabled={submitting}>
              <Send className="h-3.5 w-3.5" /> {submitting ? 'Marking…' : 'Submit'}
            </Button>
          </div>
        </div>
        <Progress value={total ? (answeredCount / total) * 100 : 0} className="mt-2.5 h-1" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="lg:sticky lg:top-[132px] lg:self-start">
          {session.stations.length > 1 ? (
            <div className="mb-2 flex gap-1 overflow-x-auto pb-1 no-scrollbar">
              {session.stations.map((item, index) => (
                <button
                  key={item.image.id}
                  type="button"
                  onClick={() => {
                    setStationIndex(index);
                    setActivePinId(null);
                  }}
                  className={`shrink-0 rounded border px-2.5 py-1.5 font-mono text-[9.5px] uppercase tracking-[0.12em] transition-colors ${
                    index === stationIndex ? 'border-primary/40 bg-accent text-accent-foreground' : 'border-border text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Station {index + 1}
                </button>
              ))}
            </div>
          ) : null}
          <AnatomyViewer
            src={station.image.file_url}
            alt={station.image.title}
            pins={station.pins}
            activePinId={activePinId}
            onPinClick={(pin) => setActivePinId(pin.id)}
            concealNames
            draft={isPractice ? drafts[station.image.id] || null : null}
            onDraftChange={
              isPractice
                ? (point) => setDrafts((prev) => ({ ...prev, [station.image.id]: point }))
                : undefined
            }
            className="max-h-[62vh] overflow-hidden"
          />
          <div className="mt-2 flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
            <span>{station.image.title}</span>
            <span>{station.pins.length} points</span>
          </div>
          {isPractice ? (
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
              Unlabelled specimen. Tap it to drop your own marker and drag it to hold your place — marking still uses
              the approved answer key.
            </p>
          ) : null}
        </div>

        <div className="space-y-4">
          {session.instructions ? (
            <div className="rounded-lg border border-border bg-card p-4 text-[12.5px] leading-relaxed text-muted-foreground">
              <p className="eyebrow mb-1.5">Instructions</p>
              {session.instructions}
            </div>
          ) : null}

          <div className="rounded-lg border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <p className="eyebrow">
                {isPractice ? 'Practice' : 'Answer sheet'} · station {stationIndex + 1}
              </p>
              <Badge variant="outline" className="font-mono text-[9px] uppercase tracking-[0.12em]">
                {station.pins.reduce((sum, pin) => sum + (pin.marks || 1), 0)} marks
              </Badge>
            </div>
            <div className="divide-y divide-border">
              {station.pins.map((pin, pinIndex) =>
                isPractice ? (
                  <PracticeQuestion
                    key={pin.id}
                    pin={pin}
                    value={answers[pin.id] || ''}
                    active={activePinId === pin.id}
                    onFocusQuestion={() => setActivePinId(pin.id)}
                    onChange={(value) => {
                      setAnswers((prev) => ({ ...prev, [pin.id]: value }));
                      clearFeedback(pin.id);
                    }}
                    feedback={feedback[pin.id]}
                    checking={checkingId === pin.id}
                    onCheck={() => checkAnswer(pin)}
                    onRetry={() => clearFeedback(pin.id)}
                    isLast={pinIndex === station.pins.length - 1}
                    onNext={() => {
                      const nextPin = station.pins[(pinIndex + 1) % station.pins.length];
                      setActivePinId(nextPin.id);
                      document.getElementById(`pin-${nextPin.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                  />
                ) : (
                  <div
                    key={pin.id}
                    id={`pin-${pin.id}`}
                    onClick={() => setActivePinId(pin.id)}
                    className={`p-4 transition-colors ${activePinId === pin.id ? 'bg-secondary/60' : ''}`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-destructive font-mono text-[10px] text-destructive-foreground">
                        {pin.number}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-medium leading-snug">{pin.prompt || 'Identify the structure indicated.'}</p>
                        <Input
                          value={answers[pin.id] || ''}
                          onChange={(event) => setAnswers((prev) => ({ ...prev, [pin.id]: event.target.value }))}
                          placeholder="Type the anatomical name"
                          className="mt-2 h-9 text-[13px]"
                          autoComplete="off"
                        />
                      </div>
                    </div>
                  </div>
                ),
              )}
            </div>
          </div>

          {error ? (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-[12.5px] text-destructive">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </div>
          ) : null}

          <Button className="h-10 w-full gap-2" onClick={() => setConfirmOpen(true)} disabled={submitting}>
            <CheckCircle2 className="h-4 w-4" /> {submitting ? 'Marking your answers…' : 'Submit and mark paper'}
          </Button>
          <p className="text-center font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
            Marked against the approved answer key
          </p>
        </div>
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit this paper?</AlertDialogTitle>
            <AlertDialogDescription>
              {answeredCount === total
                ? `All ${total} questions are answered. Your paper will be marked against the approved key immediately.`
                : `${total - answeredCount} of ${total} questions are unanswered and will score zero. Submit anyway?`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep working</AlertDialogCancel>
            <AlertDialogAction onClick={doSubmit} disabled={submitting}>Submit paper</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
