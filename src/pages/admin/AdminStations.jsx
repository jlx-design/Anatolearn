import { useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { REGIONS, regionName } from '@/lib/anatomy';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import StationKeyDialog from '@/components/admin/StationKeyDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/components/ui/use-toast';

const PAGE = 60;

export default function AdminStations() {
  const [keys, setKeys] = useState([]);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [region, setRegion] = useState('all');
  const [status, setStatus] = useState('all');
  const [shown, setShown] = useState(PAGE);
  const [editing, setEditing] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    let active = true;
    Promise.all([
      base44.entities.StationKey.filter({}, { sort: 'number', limit: 2000 }).catch(() => ({ items: [] })),
      base44.entities.AnatomicalImage.filter({}, { limit: 500 }).catch(() => ({ items: [] })),
    ])
      .then(([keyPage, imagePage]) => {
        if (!active) return;
        setKeys(keyPage.items || []);
        setImages(imagePage.items || []);
        setLoading(false);
      })
      .catch(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const titles = useMemo(() => new Map(images.map((image) => [image.id, image.title])), [images]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return keys.filter((key) => {
      if (region !== 'all' && key.region !== region) return false;
      if (status !== 'all' && (key.status || 'active') !== status) return false;
      if (!term) return true;
      return [key.structure, key.answer, titles.get(key.image_id), key.number].join(' ').toLowerCase().includes(term);
    });
  }, [keys, region, status, search, titles]);

  const health = useMemo(() => {
    const active = keys.filter((key) => (key.status || 'active') === 'active');
    return {
      active: active.length,
      hidden: keys.length - active.length,
      specimens: new Set(active.map((key) => key.image_id)).size,
      noAnswer: active.filter((key) => !key.answer).length,
    };
  }, [keys]);

  const apply = (station) => {
    setKeys((prev) =>
      prev.some((key) => key.id === station.id)
        ? prev.map((key) => (key.id === station.id ? { ...key, ...station } : key))
        : [station, ...prev],
    );
    setDialogOpen(false);
    setEditing(null);
  };

  const toggle = async (key) => {
    const next = (key.status || 'active') === 'active' ? 'hidden' : 'active';
    try {
      const { data } = await base44.functions.invoke('saveStationKey', { action: 'set_status', id: key.id, status: next });
      if (data?.error) throw new Error(data.error);
      setKeys((prev) => prev.map((item) => (item.id === key.id ? { ...item, status: next } : item)));
    } catch (err) {
      toast({ title: 'Could not update this station', description: err.message, variant: 'destructive' });
    }
  };

  const remove = async (key) => {
    try {
      const { data } = await base44.functions.invoke('saveStationKey', { action: 'delete', id: key.id });
      if (data?.error) throw new Error(data.error);
      setKeys((prev) => prev.filter((item) => item.id !== key.id));
      toast({ title: 'Station removed', description: `#${key.number} · ${key.structure}` });
    } catch (err) {
      toast({ title: 'Could not delete this station', description: err.message, variant: 'destructive' });
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Station bank"
        title="The steeplechase bank"
        description="Every numbered key the steeplechase marks against. Correct a legend name, set the answer students are marked on, hide a disputed station, or add a new one — changes reach students immediately."
        actions={
          <Button className="gap-1.5" onClick={() => { setEditing(null); setDialogOpen(true); }}>
            <Plus className="h-4 w-4" /> Add station
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Active stations', health.active],
          ['Specimens keyed', health.specimens],
          ['Answer auto-derived', health.noAnswer],
          ['Hidden', health.hidden],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-border bg-card p-3">
            <p className="eyebrow">{label}</p>
            <p className="mt-1 font-mono text-[19px] tabular-nums">{loading ? '—' : value}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => { setSearch(event.target.value); setShown(PAGE); }}
            placeholder="Search structures, specimens or numbers"
            className="h-9 pl-8 text-[13px]"
          />
        </div>
        <Select value={region} onValueChange={(value) => { setRegion(value); setShown(PAGE); }}>
          <SelectTrigger className="h-9 text-[13px] sm:w-[180px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All regions</SelectItem>
            {REGIONS.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={(value) => { setStatus(value); setShown(PAGE); }}>
          <SelectTrigger className="h-9 text-[13px] sm:w-[150px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="hidden">Hidden</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2, 3, 4].map((key) => <Skeleton key={key} className="h-16 w-full" />)}
        </div>
      ) : !filtered.length ? (
        <EmptyState
          icon={Search}
          title={keys.length ? 'No stations match this filter' : 'The bank is empty'}
          description={keys.length ? 'Try another region or status, or clear the search.' : 'Add a station to start building the steeplechase bank.'}
        />
      ) : (
        <>
          <div className="divide-y divide-border rounded-lg border border-border">
            {filtered.slice(0, shown).map((key) => (
              <div key={key.id} className="flex items-center gap-3 p-3">
                <span className="grid h-7 min-w-7 shrink-0 place-items-center rounded-full bg-primary/10 px-1.5 font-mono text-[11px] text-primary">
                  {key.number}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium">{key.structure}</p>
                  <p className="truncate text-[11.5px] text-muted-foreground">
                    {titles.get(key.image_id) || 'Specimen removed'} · {regionName(key.region)}
                    {key.answer ? ` · marked as “${key.answer}”` : ' · answer auto-derived'}
                  </p>
                </div>
                {(key.status || 'active') === 'hidden' ? (
                  <Badge variant="outline" className="hidden shrink-0 font-mono text-[9px] uppercase tracking-[0.12em] sm:inline-flex">Hidden</Badge>
                ) : null}
                <div className="flex shrink-0 items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditing(key); setDialogOpen(true); }} aria-label="Edit station">
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toggle(key)} aria-label={(key.status || 'active') === 'active' ? 'Hide station' : 'Show station'}>
                    {(key.status || 'active') === 'active' ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => remove(key)} aria-label="Delete station">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
          {shown < filtered.length ? (
            <div className="mt-5 flex justify-center">
              <Button variant="outline" onClick={() => setShown((count) => count + PAGE)}>
                Show more ({filtered.length - shown} left)
              </Button>
            </div>
          ) : null}
        </>
      )}

      <StationKeyDialog
        open={dialogOpen}
        onOpenChange={(open) => { setDialogOpen(open); if (!open) setEditing(null); }}
        station={editing}
        images={images}
        onSaved={apply}
      />
    </div>
  );
}
