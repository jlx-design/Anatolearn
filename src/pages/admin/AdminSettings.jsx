import { ShieldCheck } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import useIsAdmin from '@/hooks/useIsAdmin';
import { BRAND_NAME, BRAND_SHORT_NAME } from '@/lib/brand';
import PageHeader from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';

export default function AdminSettings() {
  const { user } = useAuth();
  const { isAdmin } = useIsAdmin();

  const rows = [
    { label: 'Application', value: BRAND_NAME },
    { label: 'Home-screen name', value: BRAND_SHORT_NAME },
    { label: 'Purpose', value: 'Applied anatomy practical examination preparation' },
    { label: 'Developer', value: 'Joshua Nyoape' },
    { label: 'Administrator email', value: 'jnyaope@gmail.com' },
    { label: 'Signed in as', value: user?.email || '—' },
    { label: 'Verified role', value: isAdmin ? 'administrator' : (user?.role || 'user') },
    { label: 'Hosting', value: 'GitHub Pages · Supabase' },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Settings"
        title="Platform administration"
        description={`Identity, security policy and application details for ${BRAND_NAME}.`}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-border bg-card">
          <div className="border-b border-border px-4 py-3">
            <p className="eyebrow">Application</p>
          </div>
          <dl className="divide-y divide-border">
            {rows.map((row) => (
              <div key={row.label} className="flex items-start justify-between gap-4 px-4 py-2.5">
                <dt className="text-[12px] text-muted-foreground">{row.label}</dt>
                <dd className="text-right text-[12.5px] font-medium">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="rounded-lg border border-border bg-card">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <p className="eyebrow">Administrator security</p>
          </div>
          <div className="space-y-3 p-4 text-[12.5px] leading-relaxed text-muted-foreground">
            <p>
              Administrator status is decided on the server, never in the browser. Every request to an administrator function
              validates the signed-in identity against the authorised address, and every content write is enforced by
              database row-level security, which only grants write access to the administrator role.
            </p>
            <p>
              Changing a URL, browser storage, or front-end code cannot grant access: the browser never holds the decision, and
              a non-administrator's write requests are rejected by the database itself.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <Badge variant="secondary" className="font-mono text-[9px] uppercase tracking-[0.12em]">server-verified</Badge>
              <Badge variant="secondary" className="font-mono text-[9px] uppercase tracking-[0.12em]">row-level security</Badge>
              <Badge variant="secondary" className="font-mono text-[9px] uppercase tracking-[0.12em]">single identity</Badge>
            </div>
            <p className="border-t border-border pt-3 text-[11.5px]">
              Retain the administrator role for jnyaope@gmail.com only. The workspace owner account jnyoape@gmail.com is also
              recognised so the platform owner can never be locked out of their own application.
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-4 lg:col-span-2">
          <p className="eyebrow mb-2">Workflow</p>
          <div className="grid gap-2 text-[12.5px] leading-relaxed text-muted-foreground sm:grid-cols-3 lg:grid-cols-6">
            {['Import specimen', 'Attach numbered key', 'Place pins', 'Administrator verification', 'Steeplechase & exams', 'Marked feedback'].map((step, index) => (
              <div key={step} className="rounded border border-border p-3">
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-primary">0{index + 1}</p>
                <p className="mt-1 text-[12px] text-foreground">{step}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
