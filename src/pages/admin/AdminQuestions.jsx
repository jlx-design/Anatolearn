import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ListChecks, Search, Trash2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { regionName } from '@/lib/anatomy';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function AdminQuestions() {
  const [pins, setPins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');

  useEffect(() => {
    let active = true;
    base44.entities.Pin.filter({}, { sort: '-created_date', limit: 300 })
      .then((page) => {
        if (!active) return;
        setPins(page.items || []);
        setLoading(false);
      })
      .catch(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return pins.filter((pin) => {
      if (status !== 'all' && pin.status !== status) return false;
      if (!term) return true;
      return [pin.structure, pin.image_title, pin.category, pin.prompt].join(' ').toLowerCase().includes(term);
    });
  }, [pins, search, status]);

  const toggle = async (pin) => {
    const next = pin.status === 'approved' ? 'draft' : 'approved';
    const { data } = await base44.functions.invoke('saveIdentificationKey', { pinId: pin.id, action: 'set_status', status: next });
    if (data?.error) return;
    setPins((prev) => prev.map((item) => (item.id === pin.id ? { ...item, status: next } : item)));
  };

  const remove = async (pin) => {
    const { data } = await base44.functions.invoke('saveIdentificationKey', { pinId: pin.id, action: 'delete' });
    if (data?.error) return;
    setPins((prev) => prev.filter((item) => item.id !== pin.id));
  };

  return (
    <div>
      <PageHeader
        eyebrow="Question bank"
        title="Identification questions"
        description="Every pin is a question. Approve, hold back or remove them here; edit coordinates and marking detail in the pin generator."
        actions={<Button asChild variant="outline"><Link to="/admin/pins">Open pin generator</Link></Button>}
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search structures or specimens" className="h-9 pl-8 text-[13px]" />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="h-9 text-[13px] sm:w-[170px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="draft">Drafts</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <Skeleton className="h-40 w-full" />
      ) : filtered.length ? (
        <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {filtered.map((pin) => (
            <div key={pin.id} className="flex flex-col gap-2 p-3.5 sm:flex-row sm:items-center">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-border font-mono text-[10px]">
                {pin.number}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium">{pin.structure}</p>
                <p className="truncate font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                  {pin.image_title || 'Specimen'} · {regionName(pin.region)} · {pin.category || 'Other'}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {pin.needs_review ? (
                  <Badge variant="outline" className="border-amber-500/40 font-mono text-[8.5px] uppercase tracking-[0.12em] text-amber-600 dark:text-amber-400">
                    needs review
                  </Badge>
                ) : null}
                <Button size="sm" variant={pin.status === 'approved' ? 'secondary' : 'outline'} className="h-7 px-2 font-mono text-[9.5px] uppercase tracking-[0.1em]" onClick={() => toggle(pin)}>
                  {pin.status}
                </Button>
                <Button asChild size="sm" variant="ghost" className="h-7 px-2 text-[11.5px]">
                  <Link to={`/admin/pins?imageId=${pin.image_id}`}>Edit</Link>
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => remove(pin)} aria-label="Delete question">
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={ListChecks}
          title="No questions match"
          description="Generate identification pins on a specimen, and they will appear here for approval."
          action={<Button asChild variant="outline"><Link to="/admin/pins">Generate pins</Link></Button>}
        />
      )}
    </div>
  );
}
