import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, LineChart as LineChartIcon, Target, TriangleAlert } from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { base44 } from '@/api/base44Client';
import { regionName } from '@/lib/anatomy';
import { formatDate, formatDuration } from '@/lib/format';
import PageHeader from '@/components/common/PageHeader';
import StatTile from '@/components/common/StatTile';
import EmptyState from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

const tooltipStyle = {
  background: 'hsl(var(--popover))',
  border: '1px solid hsl(var(--border))',
  borderRadius: 8,
  fontSize: 12,
  color: 'hsl(var(--popover-foreground))',
};

export default function Progress() {
  const [attempts, setAttempts] = useState([]);
  const [misses, setMisses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      base44.entities.Attempt.filter({}, { sort: '-created_date', limit: 100 }),
      base44.entities.AttemptAnswer.filter({ verdict: { $in: ['incorrect', 'partial'] } }, { sort: '-created_date', limit: 200 }),
    ])
      .then(([attemptPage, missPage]) => {
        if (!active) return;
        setAttempts(attemptPage.items || []);
        setMisses(missPage.items || []);
        setLoading(false);
      })
      .catch(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const summary = useMemo(() => {
    if (!attempts.length) return { total: 0, average: 0, best: 0, time: 0, questions: 0 };
    const total = attempts.length;
    const average = Math.round(attempts.reduce((sum, item) => sum + (item.percentage || 0), 0) / total);
    const best = Math.round(Math.max(...attempts.map((item) => item.percentage || 0)));
    const time = attempts.reduce((sum, item) => sum + (item.duration_seconds || 0), 0);
    const questions = attempts.reduce((sum, item) => sum + (item.question_count || 0), 0);
    return { total, average, best, time, questions };
  }, [attempts]);

  const trend = useMemo(
    () =>
      [...attempts]
        .reverse()
        .slice(-20)
        .map((item, index) => ({
          label: `#${index + 1}`,
          score: Math.round(item.percentage || 0),
        })),
    [attempts],
  );

  const regionData = useMemo(() => {
    const map = new Map();
    attempts.forEach((attempt) => {
      (attempt.region_stats || []).forEach((stat) => {
        if (!stat?.region) return;
        const current = map.get(stat.region) || { region: stat.region, correct: 0, total: 0 };
        current.correct += stat.correct || 0;
        current.total += stat.total || 0;
        map.set(stat.region, current);
      });
    });
    return [...map.values()]
      .map((item) => ({
        id: item.region,
        region: regionName(item.region).replace(' & Vertebral Column', ''),
        accuracy: item.total ? Math.round((item.correct / item.total) * 100) : 0,
        correct: item.correct,
        total: item.total,
      }))
      .sort((a, b) => a.accuracy - b.accuracy);
  }, [attempts]);

  const weakStructures = useMemo(() => {
    const map = new Map();
    misses.forEach((answer) => {
      if (!answer.correct_answer) return;
      const key = answer.correct_answer;
      const current = map.get(key) || { structure: key, region: answer.region, count: 0 };
      current.count += 1;
      map.set(key, current);
    });
    return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 6);
  }, [misses]);

  const weakestRegion = regionData[0]?.id;

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 w-full" />
        <div className="grid gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map((k) => <Skeleton key={k} className="h-24" />)}</div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="My progress"
        title="Performance, honestly measured"
        description="Every figure here comes from your own marked submissions: scores against the specimen keys, accuracy by region, and the structures you have missed most often."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to={weakestRegion ? `/steeplechase?region=${weakestRegion}` : '/steeplechase'}>Practise a weakness</Link>
          </Button>
        }
      />

      {!attempts.length ? (
        <EmptyState
          icon={LineChartIcon}
          title="No marked attempts yet"
          description="Run a steeplechase circuit or sit one of the ready-made papers. As soon as it is marked, your scores, regional accuracy and revision topics appear here."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild><Link to="/steeplechase">Start a steeplechase</Link></Button>
              <Button asChild variant="outline"><Link to="/exams">See exam papers</Link></Button>
            </div>
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile label="Exercises completed" value={summary.total} hint={`${summary.questions} structures marked`} />
            <StatTile label="Average score" value={`${summary.average}%`} accent hint="Across all submissions" />
            <StatTile label="Highest score" value={`${summary.best}%`} hint="Your best marked paper" />
            <StatTile label="Time on task" value={formatDuration(summary.time)} hint="Total time recorded in papers" />
          </div>

          <div className="rounded-lg border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div>
                <p className="eyebrow">Progress over time</p>
                <p className="mt-0.5 text-[13px] text-muted-foreground">Percentage per submission, oldest to newest</p>
              </div>
            </div>
            <div className="h-[240px] w-full p-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend} margin={{ top: 12, right: 16, left: -18, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${value}%`, 'Score']} labelFormatter={(label) => `Submission ${label}`} />
                  <Line type="monotone" dataKey="score" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={{ r: 2.5, fill: 'hsl(var(--chart-1))' }} activeDot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-lg border border-border bg-card">
              <div className="border-b border-border px-4 py-3">
                <p className="eyebrow">Accuracy by region</p>
                <p className="mt-0.5 text-[13px] text-muted-foreground">Weakest regions first</p>
              </div>
              <div className="h-[240px] w-full p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={regionData} layout="vertical" margin={{ top: 8, right: 20, left: 12, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                    <YAxis type="category" dataKey="region" width={92} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${value}%`, 'Accuracy']} />
                    <Bar dataKey="accuracy" fill="hsl(var(--chart-1))" radius={[0, 3, 3, 0]} barSize={14} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card">
              <div className="border-b border-border px-4 py-3">
                <p className="eyebrow">Frequently missed structures</p>
                <p className="mt-0.5 text-[13px] text-muted-foreground">Recommended for revision</p>
              </div>
              {weakStructures.length ? (
                <ul className="divide-y divide-border">
                  {weakStructures.map((item) => (
                    <li key={item.structure} className="flex items-center justify-between gap-3 px-4 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-medium">{item.structure}</p>
                        <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">{regionName(item.region)}</p>
                      </div>
                      <span className="shrink-0 rounded border border-border px-1.5 py-0.5 font-mono text-[9.5px] text-muted-foreground">
                        {item.count}×
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex items-center gap-2 px-4 py-6 text-[12.5px] text-muted-foreground">
                  <Target className="h-4 w-4 text-primary" /> No missed structures recorded yet.
                </div>
              )}
              {weakStructures.length ? (
                <div className="border-t border-border p-3">
                  <Button asChild variant="outline" size="sm" className="w-full gap-1.5">
                    <Link to={`/steeplechase?region=${weakStructures[0].region}`}>
                      Drill {regionName(weakStructures[0].region)} <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              ) : null}
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <p className="eyebrow">Examination history</p>
              <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">{attempts.length} attempts</span>
            </div>
            <div className="divide-y divide-border">
              {attempts.slice(0, 15).map((attempt) => (
                <Link key={attempt.id} to={`/attempt/${attempt.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-secondary/50">
                  <span className={`grid h-9 w-12 shrink-0 place-items-center rounded border font-mono text-[11px] tabular-nums ${
                    (attempt.percentage || 0) >= 50 ? 'border-primary/30 bg-accent text-accent-foreground' : 'border-destructive/30 bg-destructive/10 text-destructive'
                  }`}>
                    {Math.round(attempt.percentage || 0)}%
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-medium">{attempt.exam_title}</p>
                    <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                      {formatDate(attempt.submitted_at)} · {attempt.correct_count || 0}/{attempt.question_count || 0} correct
                    </p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                </Link>
              ))}
            </div>
          </div>

          <p className="flex items-start gap-2 text-[11.5px] leading-relaxed text-muted-foreground">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Marks are awarded on the server against the specimen's answer key and its accepted synonyms. A near-miss in spelling
            earns half a mark — never a vague resemblance.
          </p>
        </div>
      )}
    </div>
  );
}
