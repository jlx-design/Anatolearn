import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, ClipboardList, ListChecks, Play, Timer, Zap } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { REGIONS, modeName, regionName } from '@/lib/anatomy';
import PageHeader from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

function paperLink({ region = 'all', count, seconds, title }) {
  const q = new URLSearchParams({ mode: 'exam', auto: '1', region, count: String(count), seconds: String(seconds), title });
  return `/steeplechase?${q.toString()}`;
}

function PaperCard({ badge, region, title, description, questions, duration, to, icon: Icon = Play }) {
  return (
    <div className="flex flex-col rounded-lg border border-border bg-card">
      <div className="flex-1 p-5">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="rounded font-mono text-[9px] uppercase tracking-[0.14em]">{badge}</Badge>
          <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">{region}</span>
        </div>
        <h3 className="mt-3 text-[15px] font-semibold leading-snug">{title}</h3>
        {description ? <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-muted-foreground">{description}</p> : null}
        <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-3">
          <div>
            <dt className="eyebrow">Questions</dt>
            <dd className="mt-0.5 font-mono text-[13px] tabular-nums">{questions}</dd>
          </div>
          <div>
            <dt className="eyebrow">Duration</dt>
            <dd className="mt-0.5 font-mono text-[13px] tabular-nums">{duration}</dd>
          </div>
        </dl>
      </div>
      <div className="border-t border-border p-3">
        <Button asChild className="h-9 w-full gap-2">
          <Link to={to}><Icon className="h-3.5 w-3.5" /> Start paper</Link>
        </Button>
      </div>
    </div>
  );
}

export default function Exams() {
  const [exams, setExams] = useState([]);
  const [regionCounts, setRegionCounts] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      base44.entities.PracticalExam.filter({ status: 'published' }, { sort: '-created_date', limit: 40 }).catch(() => ({ items: [] })),
      base44.functions.invoke('getStations', { mode: 'summary' }).then((res) => res?.data?.summary || {}).catch(() => ({})),
    ]).then(([examPage, summary]) => {
      if (!active) return;
      setExams((examPage.items || []).filter((exam) => (exam.question_count || 0) > 0));
      setRegionCounts(summary.regions || {});
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const totalStations = useMemo(() => Object.values(regionCounts).reduce((a, b) => a + b, 0), [regionCounts]);

  const papers = useMemo(() => {
    if (!totalStations) return [];
    const list = [
      {
        key: 'full',
        badge: 'Examination',
        region: 'All regions',
        title: 'Full practical spotter',
        description: 'A mixed paper across every keyed region, run like the real steeplechase. No feedback until you finish.',
        count: Math.min(30, totalStations),
        seconds: 60,
        icon: Timer,
      },
      {
        key: 'quick',
        badge: 'Timed spotter',
        region: 'All regions',
        title: 'Quick-fire 10',
        description: 'Ten stations, thirty seconds each. A five-minute warm-up before a study session.',
        count: Math.min(10, totalStations),
        seconds: 30,
        icon: Zap,
      },
    ];
    REGIONS.forEach((r) => {
      const n = regionCounts[r.id] || 0;
      if (n >= 5) {
        list.push({
          key: r.id,
          badge: 'Examination',
          region: r.name,
          regionId: r.id,
          title: `${r.name} spotter`,
          description: `Stations drawn only from ${r.name.toLowerCase()} specimens.`,
          count: Math.min(20, n),
          seconds: 60,
          icon: Play,
        });
      }
    });
    return list;
  }, [regionCounts, totalStations]);

  return (
    <div>
      <PageHeader
        eyebrow="Examinations"
        title="Sit a practical examination"
        description="Timed papers on real cadaveric specimens, marked against the specimen's own key. Answers are revealed after you submit — never during the paper — and every attempt is saved to your progress."
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((key) => <Skeleton key={key} className="h-[220px]" />)}
        </div>
      ) : (
        <>
          {papers.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {papers.map((paper) => (
                <PaperCard
                  key={paper.key}
                  badge={paper.badge}
                  region={paper.region}
                  title={paper.title}
                  description={paper.description}
                  questions={paper.count}
                  duration={`${Math.ceil((paper.count * paper.seconds) / 60)} min`}
                  icon={paper.icon}
                  to={paperLink({ region: paper.regionId || 'all', count: paper.count, seconds: paper.seconds, title: paper.title })}
                />
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-border p-6 text-[13px] text-muted-foreground">
              No keyed stations are available yet.
            </p>
          )}

          {exams.length ? (
            <>
              <p className="eyebrow mb-3 mt-10">Set by your administrator</p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {exams.map((exam) => (
                  <PaperCard
                    key={exam.id}
                    badge={modeName(exam.mode)}
                    region={regionName(exam.region)}
                    title={exam.title}
                    description={exam.description}
                    questions={exam.question_count || 0}
                    duration={exam.duration_minutes ? `${exam.duration_minutes} min` : 'Untimed'}
                    to={`/exam/${exam.id}`}
                  />
                ))}
              </div>
            </>
          ) : null}
        </>
      )}

      <section className="mt-8 grid gap-3 sm:grid-cols-3">
        {[
          { icon: ListChecks, title: 'Specimen practice', body: 'Open any keyed specimen in the library and press Practise: instant feedback after every structure.' },
          { icon: Clock, title: 'Timed spotter', body: 'A clock runs at every station and moves you on automatically when the bell goes.' },
          { icon: ClipboardList, title: 'Examination', body: 'No feedback until the end. Then a full marked review, saved to your progress.' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-lg border border-border bg-card p-4">
              <Icon className="h-4 w-4 text-primary" strokeWidth={1.75} />
              <p className="mt-2.5 text-[13px] font-medium">{item.title}</p>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{item.body}</p>
            </div>
          );
        })}
      </section>
    </div>
  );
}
