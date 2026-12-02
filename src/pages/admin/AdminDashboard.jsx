import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BookOpen, ClipboardList, Images, Microscope,
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { regionName } from '@/lib/anatomy';
import { formatDate } from '@/lib/format';
import PageHeader from '@/components/common/PageHeader';
import StatTile from '@/components/common/StatTile';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';

const QUICK = [
  { to: '/admin/notes', label: 'Upload lecture notes', icon: BookOpen },
  { to: '/admin/images', label: 'Add a specimen', icon: Images },
  { to: '/admin/pins', label: 'Generate identification pins', icon: Microscope },
  { to: '/admin/exams', label: 'Build an examination', icon: ClipboardList },
];

export default function AdminDashboard() {
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [users, images, notes, exams, pins, attempts, recent, difficult, regions] = await Promise.all([
          base44.entities.User.list(),
          base44.entities.AnatomicalImage.count(),
          base44.entities.LectureNote.count(),
          base44.entities.PracticalExam.count(),
          base44.entities.Pin.count(),
          base44.entities.Attempt.filter({}, { sort: '-created_date', limit: 200 }),
          base44.entities.Attempt.filter({}, { sort: '-created_date', limit: 6 }),
          base44.entities.AttemptAnswer.aggregate({ query: { verdict: 'incorrect' }, groupBy: 'structure' }).catch(() => ({ rows: [] })),
          base44.entities.AttemptAnswer.aggregate({ query: { verdict: 'incorrect' }, groupBy: 'region' }).catch(() => ({ rows: [] })),
        ]);
        if (!active) return;
        const attemptItems = attempts.items || [];
        const average = attemptItems.length
          ? Math.round(attemptItems.reduce((sum, item) => sum + (item.percentage || 0), 0) / attemptItems.length)
          : 0;
        const activeStudents = new Set(attemptItems.map((item) => item.student_id).filter(Boolean)).size;
        setState({
          loading: false,
          users: users.length,
          images,
          notes,
          exams,
          pins,
          attempts: attemptItems.length,
          average,
          activeStudents,
          recent: recent.items || [],
          difficult: (difficult.rows || []).sort((a, b) => b.count - a.count).slice(0, 5),
          regions: (regions.rows || []).sort((a, b) => b.count - a.count).slice(0, 5),
        });
      } catch {
        if (active) setState({ loading: false });
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (state.loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-14 w-full" />
        <div className="grid gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map((key) => <Skeleton key={key} className="h-24" />)}</div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Platform overview"
        description="Live figures from the database — registered accounts, annotated specimens, examination papers and real student performance."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Registered accounts" value={state.users || 0} hint={`${state.activeStudents || 0} with marked attempts`} />
        <StatTile label="Anatomical images" value={state.images || 0} hint={`${state.pins || 0} approved pins`} />
        <StatTile label="Lecture notes" value={state.notes || 0} hint="Documents on file for AI reference" />
        <StatTile label="Average performance" value={`${state.average || 0}%`} accent hint="Across all submitted papers" />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Practical papers" value={state.exams || 0} hint="Draft and published" />
        <StatTile label="Questions generated" value={state.pins || 0} hint="Approved identification points" />
        <StatTile label="Attempts recorded" value={state.attempts || 0} hint="Marked submissions" />
        <StatTile label="Specimens with pins" value={state.images || 0} hint="Ready for examination" />
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {QUICK.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.to} to={item.to} className="group flex items-center gap-3 rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/40">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded border border-border bg-secondary">
                <Icon className="h-4 w-4 text-primary" strokeWidth={1.75} />
              </div>
              <span className="flex-1 text-[12.5px] font-medium leading-snug">{item.label}</span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>
          );
        })}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-border bg-card">
          <div className="border-b border-border px-4 py-3">
            <p className="eyebrow">Most difficult structures</p>
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">Where students lose the most marks</p>
          </div>
          {state.difficult?.length ? (
            <ul className="divide-y divide-border">
              {state.difficult.map((row) => (
                <li key={row.structure} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="truncate text-[12.5px]">{row.structure}</span>
                  <Badge variant="outline" className="shrink-0 font-mono text-[9.5px]">{row.count} misses</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-[12.5px] text-muted-foreground">No marked attempts yet — this fills as students submit.</p>
          )}
        </div>

        <div className="rounded-lg border border-border bg-card">
          <div className="border-b border-border px-4 py-3">
            <p className="eyebrow">Weakest regions</p>
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">Incorrect answers by anatomical region</p>
          </div>
          {state.regions?.length ? (
            <ul className="divide-y divide-border">
              {state.regions.map((row) => (
                <li key={row.region} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="truncate text-[12.5px]">{regionName(row.region)}</span>
                  <Badge variant="outline" className="shrink-0 font-mono text-[9.5px]">{row.count} misses</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-[12.5px] text-muted-foreground">No regional data yet.</p>
          )}
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="eyebrow">Recent student activity</p>
          <Link to="/admin/students" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:underline">
            All students <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        {state.recent?.length ? (
          <div className="divide-y divide-border">
            {state.recent.map((attempt) => (
              <div key={attempt.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-medium">{attempt.exam_title}</p>
                  <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                    {formatDate(attempt.submitted_at)} · {attempt.question_count || 0} questions
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className={`font-mono text-[12px] tabular-nums ${(attempt.percentage || 0) >= 50 ? 'text-primary' : 'text-destructive'}`}>
                    {Math.round(attempt.percentage || 0)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="px-4 py-6 text-[12.5px] text-muted-foreground">No attempts recorded yet.</p>
        )}
      </div>
    </div>
  );
}
