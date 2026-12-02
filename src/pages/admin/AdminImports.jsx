import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Loader2, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { ANATOMICAL_SYSTEMS, REGIONS } from '@/lib/anatomy';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import ImportCandidateCard from '@/components/admin/ImportCandidateCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/components/ui/use-toast';

const PROGRESS_LABELS = [
  { key: 'total', label: 'Records' },
  { key: 'imported', label: 'Imported' },
  { key: 'review', label: 'Needs review' },
  { key: 'blocked', label: 'Licence blocked' },
  { key: 'failed', label: 'Failed' },
];

export default function AdminImports() {
  const { toast } = useToast();
  const [sources, setSources] = useState([]);
  const [source, setSource] = useState('wikimedia');
  const [term, setTerm] = useState('brachial plexus');
  const [system, setSystem] = useState('all');
  const [region, setRegion] = useState('all');
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState([]);
  const [searching, setSearching] = useState(false);
  const [importing, setImporting] = useState(false);
  const [searched, setSearched] = useState(false);
  const [progress, setProgress] = useState(null);

  const loadProgress = useCallback(async () => {
    try {
      const response = await base44.functions.invoke('importAnatomyImages', { action: 'progress' });
      setProgress(response.data?.progress || null);
    } catch {
      setProgress(null);
    }
  }, []);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  const runSearch = useCallback(async () => {
    setSearching(true);
    try {
      const response = await base44.functions.invoke('searchAnatomyImages', {
        source,
        term,
        system: system === 'all' ? '' : system,
        region: region === 'all' ? '' : region,
        limit: 24,
      });
      const data = response.data || {};
      if (data.sources) setSources(data.sources);
      setResults(data.results || []);
      setSelected([]);
      setSearched(true);
      if (data.not_connected) {
        toast({ title: 'Source not connected', description: data.not_connected });
      }
    } catch (error) {
      toast({
        title: 'Search failed',
        description: error?.response?.data?.error || error.message,
        variant: 'destructive',
      });
    } finally {
      setSearching(false);
    }
  }, [source, term, system, region, toast]);

  const toggle = (candidate) => {
    setSelected((current) =>
      current.includes(candidate.external_id)
        ? current.filter((id) => id !== candidate.external_id)
        : [...current, candidate.external_id],
    );
  };

  const runImport = async () => {
    const items = results.filter((item) => selected.includes(item.external_id));
    if (!items.length) return;
    setImporting(true);
    try {
      const response = await base44.functions.invoke('importAnatomyImages', {
        items,
        system: system === 'all' ? '' : system,
        region: region === 'all' ? '' : region,
      });
      const data = response.data || {};
      toast({
        title: `${data.imported || 0} imported`,
        description: [
          data.blocked ? `${data.blocked} held back by licence` : null,
          data.duplicates ? `${data.duplicates} already in the library` : null,
          data.failed ? `${data.failed} could not be read` : null,
        ].filter(Boolean).join(' · ') || 'Review them in the image library before publishing.',
      });
      setSelected([]);
      await Promise.all([runSearch(), loadProgress()]);
    } catch (error) {
      toast({
        title: 'Import failed',
        description: error?.response?.data?.error || error.message,
        variant: 'destructive',
      });
    } finally {
      setImporting(false);
    }
  };

  const retryFailed = async () => {
    try {
      const response = await base44.functions.invoke('importAnatomyImages', { action: 'retry_failed' });
      const data = response.data || {};
      toast({ title: `Recovered ${data.recovered || 0} of ${data.retried || 0}`, description: 'Failed imports that now load are marked imported again.' });
      await loadProgress();
    } catch (error) {
      toast({ title: 'Retry failed', description: error?.response?.data?.error || error.message, variant: 'destructive' });
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Anatomy image imports"
        description="Search licensed external collections and pull their metadata into the library. Every import keeps its source, creator and licence, and arrives as a draft for your verification."
        actions={
          <Button variant="outline" size="sm" onClick={retryFailed} className="gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" /> Retry failed
          </Button>
        }
      />

      {progress ? (
        <div className="panel mb-6 grid grid-cols-2 divide-y divide-border sm:grid-cols-5 sm:divide-y-0 sm:divide-x">
          {PROGRESS_LABELS.map((item) => (
            <div key={item.key} className="px-4 py-3">
              <p className="eyebrow">{item.label}</p>
              <p className="mt-1 font-heading text-[20px] font-semibold tabular-nums">{progress[item.key] ?? 0}</p>
            </div>
          ))}
        </div>
      ) : null}

      <div className="panel mb-6 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Select value={source} onValueChange={setSource}>
            <SelectTrigger className="h-9 w-full text-[13px] sm:w-[210px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sources.length ? (
                sources.map((item) => (
                  <SelectItem key={item.key} value={item.key}>{item.name}</SelectItem>
                ))
              ) : (
                <SelectItem value="wikimedia">Wikimedia Commons</SelectItem>
              )}
            </SelectContent>
          </Select>
          <div className="relative min-w-[180px] flex-1">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && runSearch()}
              placeholder="Structure, region or topic"
              className="h-9 pl-8 text-[13px]"
            />
          </div>
          <Select value={system} onValueChange={setSystem}>
            <SelectTrigger className="h-9 w-full text-[13px] sm:w-[165px]">
              <SelectValue placeholder="All systems" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All systems</SelectItem>
              {ANATOMICAL_SYSTEMS.map((item) => (
                <SelectItem key={item} value={item}>{item}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={region} onValueChange={setRegion}>
            <SelectTrigger className="h-9 w-full text-[13px] sm:w-[165px]">
              <SelectValue placeholder="All regions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All regions</SelectItem>
              {REGIONS.map((item) => (
                <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={runSearch} disabled={searching} className="h-9 gap-1.5">
            {searching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
            Search
          </Button>
        </div>

        {sources.some((item) => item.status !== 'connected') ? (
          <div className="mt-3 space-y-1.5 rounded-md border border-border bg-secondary/40 p-3">
            {sources.filter((item) => item.status !== 'connected').map((item) => (
              <p key={item.key} className="flex gap-2 text-[11.5px] leading-relaxed text-muted-foreground">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                <span><span className="font-medium text-foreground">{item.name}</span> — {item.note}</span>
              </p>
            ))}
          </div>
        ) : null}
      </div>

      {searched ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            {results.length} results · {selected.length} selected
          </p>
          <Button
            size="sm"
            onClick={runImport}
            disabled={!selected.length || importing}
            className="gap-1.5"
          >
            {importing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            Import selected
          </Button>
        </div>
      ) : null}

      {searching && !results.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((key) => (
            <div key={key} className="h-[230px] animate-pulse rounded-lg border border-border bg-card" />
          ))}
        </div>
      ) : results.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {results.map((candidate) => (
            <ImportCandidateCard
              key={candidate.external_id}
              candidate={candidate}
              selected={selected.includes(candidate.external_id)}
              onToggle={toggle}
            />
          ))}
        </div>
      ) : searched ? (
        <EmptyState
          icon={ShieldCheck}
          title="Nothing returned for that search"
          description="Try a broader term such as 'brachial plexus' or 'femoral triangle'. Only raster images from licensed collections are listed."
        />
      ) : (
        <EmptyState
          icon={CheckCircle2}
          title="Search a licensed collection to begin"
          description="Results show the licence read from the source. Assets whose licence does not confirm commercial use and redistribution are imported as blocked drafts, never published."
        />
      )}
    </div>
  );
}
