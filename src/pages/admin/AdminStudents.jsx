import { useEffect, useMemo, useState } from 'react';
import { Users } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/common/PageHeader';
import StatTile from '@/components/common/StatTile';
import EmptyState from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';

export default function AdminStudents() {
  const [state, setState] = useState({ loading: true, users: [], profiles: [], attempts: [] });

  useEffect(() => {
    let active = true;
    Promise.all([
      base44.entities.User.list(),
      base44.entities.StudentProfile.list(),
      base44.entities.Attempt.filter({}, { sort: '-created_date', limit: 300 }),
    ])
      .then(([users, profiles, attemptPage]) => {
        if (!active) return;
        setState({ loading: false, users: users || [], profiles: profiles || [], attempts: attemptPage.items || [] });
      })
      .catch(() => active && setState((prev) => ({ ...prev, loading: false })));
    return () => {
      active = false;
    };
  }, []);

  const rows = useMemo(() => {
    const byStudent = new Map();
    state.attempts.forEach((attempt) => {
      const key = attempt.student_id || attempt.created_by_id;
      if (!key) return;
      const current = byStudent.get(key) || { count: 0, total: 0 };
      current.count += 1;
      current.total += attempt.percentage || 0;
      byStudent.set(key, current);
    });
    const profileByEmail = new Map(state.profiles.map((profile) => [profile.email, profile]));
    return state.users.map((user) => {
      const profile = profileByEmail.get(user.email) || {};
      const stats = byStudent.get(user.id) || { count: 0, total: 0 };
      return {
        id: user.id,
        name: user.full_name || profile.full_name || 'Unnamed',
        email: user.email,
        role: user.role,
        university: profile.university || '',
        programme: profile.programme || '',
        level: profile.level || '',
        attempts: stats.count,
        average: stats.count ? Math.round(stats.total / stats.count) : null,
      };
    }).sort((a, b) => (b.average || 0) - (a.average || 0));
  }, [state.users, state.profiles, state.attempts]);

  const overall = useMemo(() => {
    const graded = rows.filter((row) => row.attempts > 0);
    return {
      registered: rows.length,
      active: graded.length,
      average: graded.length ? Math.round(graded.reduce((sum, row) => sum + (row.average || 0), 0) / graded.length) : 0,
    };
  }, [rows]);

  if (state.loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Student analytics"
        title="Cohort and individual performance"
        description="Every account registered to the platform, with marked attempt counts and averages computed from their own submissions."
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatTile label="Registered accounts" value={overall.registered} />
        <StatTile label="Active learners" value={overall.active} hint="At least one marked paper" />
        <StatTile label="Cohort average" value={`${overall.average}%`} accent hint="Across active learners" />
      </div>

      {rows.length ? (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="hidden grid-cols-[1.6fr_1.4fr_0.6fr_0.6fr] gap-3 border-b border-border px-4 py-2.5 sm:grid">
            <span className="eyebrow">Student</span>
            <span className="eyebrow">Programme</span>
            <span className="eyebrow text-right">Attempts</span>
            <span className="eyebrow text-right">Average</span>
          </div>
          <div className="divide-y divide-border">
            {rows.map((row) => (
              <div key={row.id} className="grid gap-1 px-4 py-3 sm:grid-cols-[1.6fr_1.4fr_0.6fr_0.6fr] sm:items-center sm:gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">{row.name}</p>
                  <p className="truncate text-[11.5px] text-muted-foreground">{row.email}</p>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[12px]">{row.programme || '—'}</p>
                  <p className="truncate font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                    {[row.university, row.level].filter(Boolean).join(' · ') || 'Profile not completed'}
                  </p>
                </div>
                <p className="font-mono text-[12px] tabular-nums sm:text-right">{row.attempts}</p>
                <p className={`font-mono text-[12px] tabular-nums sm:text-right ${row.average == null ? 'text-muted-foreground' : row.average >= 50 ? 'text-primary' : 'text-destructive'}`}>
                  {row.average == null ? '—' : `${row.average}%`}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <EmptyState icon={Users} title="No accounts yet" description="Students appear here as soon as they register." />
      )}
    </div>
  );
}
