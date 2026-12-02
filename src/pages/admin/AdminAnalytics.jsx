import { useEffect, useMemo, useState } from 'react';
import { Loader2, RefreshCw, Search } from 'lucide-react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { supabase } from '@/api/supabaseClient';
import PageHeader from '@/components/common/PageHeader';
import StatTile from '@/components/common/StatTile';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const RANGES = [7, 30, 90];

// Chart colours follow the active theme so the graphs match the rest of the app.
const C = {
  primary: 'hsl(var(--primary))',
  muted: 'hsl(var(--muted-foreground))',
  grid: 'hsl(var(--border))',
  accent: '#d97706',
};

const shortDay = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' });
const ago = (iso) => {
  if (!iso) return 'Never';
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 2) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  const days = Math.round(hrs / 24);
  return days === 1 ? 'Yesterday' : `${days} days ago`;
};
const sum = (rows, key) => rows.reduce((total, row) => total + (Number(row[key]) || 0), 0);
const pctChange = (now, before) => (before ? Math.round(((now - before) / before) * 100) : null);

function ChartCard({ title, hint, children }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="text-[14px] font-semibold">{title}</p>
      {hint ? <p className="mt-0.5 text-[12px] text-muted-foreground">{hint}</p> : null}
      <div className="mt-4 h-[220px]">{children}</div>
    </div>
  );
}

const axis = { fontSize: 11, fill: 'hsl(var(--muted-foreground))' };
const tooltipStyle = {
  contentStyle: { background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 },
  labelStyle: { fontWeight: 600 },
};

/** Plain-language observations computed from the numbers, so the page explains itself. */
function buildInsights(data, range) {
  const t = data.totals;
  const daily = data.daily || [];
  const half = Math.floor(daily.length / 2);
  const recent = daily.slice(half);
  const earlier = daily.slice(0, half);
  const out = [];

  const stickiness = t.mau ? Math.round((t.dau / t.mau) * 100) : 0;
  out.push(
    t.mau
      ? `${stickiness}% of this month's active students opened the app today (daily ÷ monthly active). Around 20% is healthy for a study tool; higher means a daily habit.`
      : 'No student activity has been recorded yet. Activity is counted from today, each time a signed-in student opens the app.',
  );

  const actNow = sum(recent, 'active');
  const actBefore = sum(earlier, 'active');
  const actChange = pctChange(actNow, actBefore);
  if (actChange !== null) {
    out.push(`Student visits in the second half of the last ${range} days are ${actChange >= 0 ? 'up' : 'down'} ${Math.abs(actChange)}% on the first half.`);
  }

  if (t.never_active > 0) {
    out.push(`${t.never_active} registered ${t.never_active === 1 ? 'account has' : 'accounts have'} not opened the app since activity tracking began — a reminder message could bring them back.`);
  }

  const { returning_7d: back = 0, one_visit_7d: once = 0 } = data.retention || {};
  if (back + once > 0) {
    out.push(`In the last 7 days, ${back} ${back === 1 ? 'student' : 'students'} came back on two or more days and ${once} visited only once.`);
  }

  const attempts = sum(daily, 'attempts');
  const tutor = sum(daily, 'tutor');
  if (attempts || tutor) {
    out.push(`Over ${range} days: ${attempts} marked ${attempts === 1 ? 'paper' : 'papers'} and ${tutor} AI tutor ${tutor === 1 ? 'question' : 'questions'}.`);
  }

  const busiest = [...daily].sort((a, b) => b.active - a.active)[0];
  if (busiest && busiest.active > 0) out.push(`Busiest day: ${shortDay(busiest.day)}, with ${busiest.active} active ${busiest.active === 1 ? 'student' : 'students'}.`);

  return out;
}

export default function AdminAnalytics() {
  const [range, setRange] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    supabase.rpc('admin_analytics', { p_days: range }).then(({ data: result, error: err }) => {
      if (!alive) return;
      if (err) setError(err.message);
      else setData(result);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [range, tick]);

  const daily = useMemo(() => (data?.daily || []).map((row) => ({ ...row, label: shortDay(row.day) })), [data]);
  const insights = useMemo(() => (data ? buildInsights(data, range) : []), [data, range]);
  const users = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data?.users || [];
    return q ? list.filter((u) => `${u.name} ${u.email} ${u.programme} ${u.university}`.toLowerCase().includes(q)) : list;
  }, [data, query]);

  const t = data?.totals || {};

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Usage analytics"
        description="Who is using Anatolearn, how often, and what they do. Activity is counted once per student per day when a signed-in student opens the app."
        actions={
          <div className="flex items-center gap-1.5">
            {RANGES.map((r) => (
              <Button key={r} size="sm" variant={range === r ? 'default' : 'outline'} onClick={() => setRange(r)}>
                {r} days
              </Button>
            ))}
            <Button size="sm" variant="ghost" onClick={() => setTick((n) => n + 1)} aria-label="Refresh">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        }
      />

      {error ? (
        <div className="rounded-lg border border-destructive/40 p-4 text-[13px] text-destructive">Could not load analytics: {error}</div>
      ) : null}

      {loading && !data ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : null}

      {data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile label="Registered students" value={t.users ?? 0} hint={`${t.new_7d ?? 0} joined this week · ${t.new_today ?? 0} today`} />
            <StatTile label="Active today" value={t.dau ?? 0} accent hint="Daily active users" />
            <StatTile label="Active this week" value={t.wau ?? 0} hint="Weekly active users" />
            <StatTile label="Active this month" value={t.mau ?? 0} hint={`${t.mau ? Math.round((t.dau / t.mau) * 100) : 0}% came back today`} />
            <StatTile label="Papers marked" value={t.attempts ?? 0} hint={`${t.attempts_7d ?? 0} in the last 7 days`} />
            <StatTile label="AI tutor questions" value={t.tutor_7d ?? 0} hint={`Last 7 days · ${t.tutor_today ?? 0} today`} />
            <StatTile label="Returning students" value={data.retention?.returning_7d ?? 0} hint="Active on 2+ days this week" />
            <StatTile label="Never opened the app" value={t.never_active ?? 0} hint="Since tracking began" />
          </div>

          <div className="rounded-lg border border-border bg-card p-4">
            <p className="text-[14px] font-semibold">What the numbers say</p>
            <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-muted-foreground">
              {insights.map((line) => (
                <li key={line} className="flex gap-2">
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard title="Daily active students" hint="Signed-in students who opened the app each day">
              <ResponsiveContainer>
                <AreaChart data={daily} margin={{ left: -20, right: 8, top: 4 }}>
                  <CartesianGrid stroke={C.grid} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} minTickGap={18} />
                  <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip {...tooltipStyle} />
                  <Area type="monotone" dataKey="active" name="Active students" stroke={C.primary} fill={C.primary} fillOpacity={0.15} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Total students" hint="Registered accounts over time">
              <ResponsiveContainer>
                <LineChart data={daily} margin={{ left: -20, right: 8, top: 4 }}>
                  <CartesianGrid stroke={C.grid} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} minTickGap={18} />
                  <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip {...tooltipStyle} />
                  <Line type="monotone" dataKey="total_users" name="Total students" stroke={C.primary} strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="New sign-ups per day">
              <ResponsiveContainer>
                <BarChart data={daily} margin={{ left: -20, right: 8, top: 4 }}>
                  <CartesianGrid stroke={C.grid} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} minTickGap={18} />
                  <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="signups" name="New students" fill={C.primary} radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Study activity per day" hint="Marked papers and AI tutor questions">
              <ResponsiveContainer>
                <BarChart data={daily} margin={{ left: -20, right: 8, top: 4 }}>
                  <CartesianGrid stroke={C.grid} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} minTickGap={18} />
                  <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="attempts" name="Papers marked" fill={C.primary} radius={[3, 3, 0, 0]} />
                  <Bar dataKey="tutor" name="Tutor questions" fill={C.accent} radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Average score per day" hint="Mean percentage across papers marked that day">
              <ResponsiveContainer>
                <LineChart data={daily} margin={{ left: -20, right: 8, top: 4 }}>
                  <CartesianGrid stroke={C.grid} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} minTickGap={18} />
                  <YAxis tick={axis} tickLine={false} axisLine={false} domain={[0, 100]} unit="%" />
                  <Tooltip {...tooltipStyle} />
                  <Line type="monotone" dataKey="avg_score" name="Average score" stroke={C.primary} strokeWidth={2} connectNulls dot={{ r: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <div className="rounded-lg border border-border bg-card">
            <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[14px] font-semibold">Students</p>
                <p className="text-[12px] text-muted-foreground">Most recently active first</p>
              </div>
              <div className="relative sm:w-64">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email, programme" className="pl-9" />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-[13px]">
                <thead className="text-[12px] text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="px-4 py-2.5 font-medium">Student</th>
                    <th className="px-4 py-2.5 font-medium">Programme</th>
                    <th className="px-4 py-2.5 font-medium">Joined</th>
                    <th className="px-4 py-2.5 font-medium">Last active</th>
                    <th className="px-4 py-2.5 text-right font-medium">Days active</th>
                    <th className="px-4 py-2.5 text-right font-medium">Papers</th>
                    <th className="px-4 py-2.5 text-right font-medium">Avg score</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.email} className="border-b border-border last:border-0">
                      <td className="px-4 py-2.5">
                        <p className="font-medium">{u.name || '—'}</p>
                        <p className="text-[12px] text-muted-foreground">{u.email}</p>
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">{[u.programme, u.university].filter(Boolean).join(' · ') || '—'}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">{new Date(u.joined).toLocaleDateString()}</td>
                      <td className="px-4 py-2.5">{ago(u.last_seen)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{u.active_days}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{u.attempts}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{u.avg_score == null ? '—' : `${u.avg_score}%`}</td>
                    </tr>
                  ))}
                  {!users.length ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">No students match.</td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
