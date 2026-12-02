import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Images, Target, Timer, TrendingUp, Trophy, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { BRAND_NAME } from '@/lib/brand';
import { REGIONS, modeName, regionName } from '@/lib/anatomy';
import StatTile from '@/components/common/StatTile';
import EmptyState from '@/components/common/EmptyState';
import { Image } from '@/components/ui/image';
import { Button } from '@/components/ui/button';

export default function Home() {
  const { user } = useAuth();
  const [data, setData] = useState({ loading: true, attempts: [], exams: [], images: [], counts: {}, totalImages: 0 });
  const [showGuide, setShowGuide] = useState(() => {
    try {
      return localStorage.getItem('jln_guide_dismissed') !== '1';
    } catch {
      return true;
    }
  });
  const dismissGuide = () => {
    setShowGuide(false);
    try {
      localStorage.setItem('jln_guide_dismissed', '1');
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [attemptPage, examPage, imagePage, agg, totalImages] = await Promise.all([
          base44.entities.Attempt.filter({}, { sort: '-created_date', limit: 60 }),
          base44.entities.PracticalExam.filter({ status: 'published' }, { sort: '-created_date', limit: 3 }),
          base44.entities.AnatomicalImage.filter({ status: 'published' }, { sort: '-created_date', limit: 3 }),
          base44.entities.AnatomicalImage.aggregate({ query: { status: 'published' }, groupBy: 'region' }).catch(() => ({ rows: [] })),
          base44.entities.AnatomicalImage.count({ status: 'published' }).catch(() => 0),
        ]);
        if (!active) return;
        const counts = {};
        (agg?.rows || []).forEach((row) => {
          counts[row.region] = row.count;
        });
        setData({
          loading: false,
          attempts: attemptPage.items || [],
          exams: (examPage.items || []).filter((exam) => (exam.question_count || 0) > 0),
          images: imagePage.items || [],
          counts,
          totalImages,
        });
      } catch {
        if (active) setData((prev) => ({ ...prev, loading: false }));
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const attempts = data.attempts;
    if (!attempts.length) return { completed: 0, average: 0, best: 0, questions: 0 };
    const average = Math.round(attempts.reduce((sum, a) => sum + (a.percentage || 0), 0) / attempts.length);
    const best = Math.round(Math.max(...attempts.map((a) => a.percentage || 0)));
    const questions = attempts.reduce((sum, a) => sum + (a.question_count || 0), 0);
    return { completed: attempts.length, average, best, questions };
  }, [data.attempts]);

  const firstName = (user?.full_name || '').split(' ')[0] || 'Doctor';
  const hero = data.images[0];

  return (
    <div className="space-y-10">
      <section className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-stretch">
        <div className="flex flex-col justify-center py-2">
          <p className="eyebrow">{BRAND_NAME} · Applied anatomy</p>
          <h1 className="mt-3 max-w-xl text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[42px]">
            Read the body.
            <br />
            <span className="text-primary">Then prove it.</span>
          </h1>
          <p className="mt-4 max-w-lg text-[13.5px] leading-relaxed text-muted-foreground">
            Welcome back, {firstName}. Work through cadaveric specimens region by region, then run a timed steeplechase circuit
            and have every answer marked against the specimen's key.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <Button asChild size="lg" className="h-10 gap-2 px-5">
              <Link to="/steeplechase">
                <Timer className="h-4 w-4" />
                Start a steeplechase
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="h-10 gap-2 px-5">
              <Link to="/library">
                <Images className="h-4 w-4" />
                Browse specimens
              </Link>
            </Button>
          </div>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            <span>{data.totalImages} specimen plates</span>
            <span>·</span>
            <span>8 anatomical regions</span>
            <span>·</span>
            <span>Marked against the specimen key</span>
          </div>
        </div>

        <div className="relative min-h-[240px] overflow-hidden rounded-lg border border-border">
          {hero ? (
            <>
              <Image src={hero.file_url} alt={hero.title} className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-white/70">Latest specimen</p>
                  <p className="mt-1 truncate text-[14px] font-medium text-white">{hero.title}</p>
                  <p className="mt-0.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-white/60">{regionName(hero.region)}</p>
                </div>
                <Button asChild size="sm" variant="secondary" className="h-8 shrink-0">
                  <Link to={`/library/${hero.id}`}>Open</Link>
                </Button>
              </div>
            </>
          ) : (
            <div className="specimen-plate absolute inset-0 grid place-items-center p-8 text-center">
              <div>
                <Images className="mx-auto h-5 w-5 text-white/40" />
                <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.18em] text-white/50">Awaiting the first specimen</p>
                <p className="mx-auto mt-2 max-w-[220px] text-[12px] leading-relaxed text-white/40">
                  Anatomical plates and cadaveric photographs appear here once uploaded by the administrator.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {showGuide && !data.loading && !data.attempts.length ? (
        <section className="relative rounded-xl border border-primary/30 bg-primary/[0.04] p-5 sm:p-6">
          <button type="button" onClick={dismissGuide} aria-label="Dismiss" className="absolute right-3 top-3 rounded p-1 text-muted-foreground hover:bg-secondary">
            <X className="h-4 w-4" />
          </button>
          <p className="eyebrow !text-primary">New here? How a station works</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {[
              ['1', 'Find the number', 'Each station asks for one structure, e.g. “Name structure 11”. Look for that number on the numbered key.'],
              ['2', 'Match it to the specimen', 'Switch to the Specimen tab (or pinch to zoom) and find the same place on the real dissection.'],
              ['3', 'Type the name', 'Abbreviations like n., a., v. are fine and near-miss spelling earns half a mark. The bell moves you on.'],
            ].map(([n, title, body]) => (
              <div key={n} className="flex gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary font-mono text-[12px] text-primary-foreground">{n}</span>
                <div>
                  <p className="text-[13.5px] font-medium">{title}</p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">{body}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button asChild size="sm" className="gap-1.5">
              <Link to="/steeplechase?auto=1&count=10&seconds=60&title=Warm-up%20circuit">
                <Timer className="h-3.5 w-3.5" /> Try a 10-station warm-up
              </Link>
            </Button>
            <Button size="sm" variant="ghost" onClick={dismissGuide}>Got it</Button>
          </div>
        </section>
      ) : null}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Practical exercises" value={stats.completed} hint="Attempts recorded on your account" />
        <StatTile label="Average score" value={`${stats.average}%`} accent hint="Across every submitted exercise" />
        <StatTile label="Best performance" value={`${stats.best}%`} hint="Your highest marked attempt" />
        <StatTile label="Structures identified" value={stats.questions} hint="Questions marked against the key" />
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between">
          <div>
            <p className="eyebrow">Library</p>
            <h2 className="mt-1 text-[19px] font-semibold tracking-tight">Regions of the body</h2>
          </div>
          <Link to="/library" className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-primary hover:underline">
            Full library <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {REGIONS.map((region) => (
            <Link
              key={region.id}
              to={`/library?region=${region.id}`}
              className="group flex flex-col justify-between rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/40"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-[13px] font-medium leading-snug">{region.name}</p>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </div>
              <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                {data.counts[region.id] || 0} plate{(data.counts[region.id] || 0) === 1 ? '' : 's'}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <div className="mb-3 flex items-end justify-between">
            <h2 className="text-[17px] font-semibold tracking-tight">Examinations</h2>
            <Link to="/exams" className="text-[12.5px] font-medium text-primary hover:underline">All exams</Link>
          </div>
          {data.exams.length ? (
            <div className="divide-y divide-border rounded-lg border border-border bg-card">
              {data.exams.map((exam) => (
                <Link key={exam.id} to={`/exam/${exam.id}`} className="flex items-center justify-between gap-4 p-4 transition-colors hover:bg-secondary/50">
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-medium">{exam.title}</p>
                    <p className="mt-0.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                      {modeName(exam.mode)} · {exam.question_count || 0} questions · {regionName(exam.region)}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              ))}
            </div>
          ) : (
            <Link
              to="/exams"
              className="flex items-center justify-between gap-4 rounded-lg border border-border bg-card p-5 transition-colors hover:border-primary/40"
            >
              <div className="flex items-start gap-3">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-border bg-secondary">
                  <Timer className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-[13.5px] font-medium">Ready-made papers — sit one now</p>
                  <p className="mt-1 max-w-md text-[12.5px] leading-relaxed text-muted-foreground">
                    Full spotter, quick-fire 10 and region papers, timed and marked against the specimen keys.
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Link>
          )}
        </div>

        <div>
          <div className="mb-3 flex items-end justify-between">
            <h2 className="text-[17px] font-semibold tracking-tight">Your activity</h2>
            <Link to="/progress" className="text-[12.5px] font-medium text-primary hover:underline">Analytics</Link>
          </div>
          {data.attempts.length ? (
            <div className="divide-y divide-border rounded-lg border border-border bg-card">
              {data.attempts.slice(0, 5).map((attempt) => (
                <Link key={attempt.id} to={`/attempt/${attempt.id}`} className="flex items-center gap-3 p-3.5 transition-colors hover:bg-secondary/50">
                  <span className="grid h-9 w-11 shrink-0 place-items-center rounded border border-border bg-secondary font-mono text-[11px] tabular-nums">
                    {Math.round(attempt.percentage || 0)}%
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-medium">{attempt.exam_title}</p>
                    <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                      {modeName(attempt.mode)} · {attempt.correct_count || 0}/{attempt.question_count || 0} correct
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Target}
              title="Nothing marked yet"
              description="Run your first steeplechase circuit and your scores and weak regions start showing here."
            />
          )}
        </div>
      </section>

      <section className="flex flex-col items-start justify-between gap-4 rounded-lg border border-border bg-card p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-md border border-border bg-secondary">
            <Trophy className="h-4 w-4 text-primary" />
          </div>
          <div>
            <p className="text-[13.5px] font-medium">Marked, not guessed</p>
            <p className="mt-1 max-w-lg text-[12.5px] leading-relaxed text-muted-foreground">
              Every answer is compared against the specimen's key, accepted synonyms and abbreviations, with half marks for a
              near-miss in spelling.
            </p>
          </div>
        </div>
        <Button asChild variant="outline" className="gap-2">
          <Link to="/tutor">
            <TrendingUp className="h-4 w-4" /> Ask the tutor
          </Link>
        </Button>
      </section>
    </div>
  );
}
