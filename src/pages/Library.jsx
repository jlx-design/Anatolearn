import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, FileText, Images, Search, Timer } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { ACCESS_TIERS, DIFFICULTIES, IMAGE_CATEGORIES, REGIONS, regionName } from '@/lib/anatomy';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import { Image } from '@/components/ui/image';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/use-toast';

const PAGE_SIZE = 24;

export default function Library() {
  const [searchParams, setSearchParams] = useSearchParams();
  const region = searchParams.get('region') || 'all';
  const [category, setCategory] = useState('all');
  const [difficulty, setDifficulty] = useState('all');
  const [access, setAccess] = useState('all');
  const [keyedOnly, setKeyedOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [images, setImages] = useState([]);
  const [notes, setNotes] = useState([]);
  const [keyCounts, setKeyCounts] = useState({});
  const [shown, setShown] = useState(PAGE_SIZE);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  // Which specimens have an answer key (counts only — the answers stay on the server).
  useEffect(() => {
    let active = true;
    base44.functions
      .invoke('getStations', { mode: 'summary' })
      .then((res) => {
        if (!active) return;
        setKeyCounts(res?.data?.summary?.images || {});
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setShown(PAGE_SIZE);
    const query = { status: 'published' };
    if (region !== 'all') query.region = region;
    if (category !== 'all') query.category = category;
    if (difficulty !== 'all') query.difficulty = difficulty;
    if (access !== 'all') query.access_tier = access;

    Promise.all([
      base44.entities.AnatomicalImage.filter(query, { sort: '-created_date', limit: 1000 }),
      base44.entities.LectureNote.filter({ status: 'published' }, { sort: '-created_date', limit: 200 }),
    ])
      .then(([imagePage, notePage]) => {
        if (!active) return;
        setImages(imagePage.items || []);
        setNotes(notePage.items || []);
        setLoading(false);
      })
      .catch(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [region, category, difficulty, access]);

  const filteredImages = useMemo(() => {
    const term = search.trim().toLowerCase();
    let list = images;
    if (keyedOnly) list = list.filter((image) => keyCounts[image.id]);
    if (term) {
      list = list.filter((image) =>
        [image.title, image.topic, image.category, regionName(image.region)].join(' ').toLowerCase().includes(term),
      );
    }
    // Keyed specimens first, so students see what they can practise straight away.
    return [...list].sort((a, b) => (keyCounts[b.id] ? 1 : 0) - (keyCounts[a.id] ? 1 : 0));
  }, [images, search, keyedOnly, keyCounts]);

  const filteredNotes = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return notes;
    return notes.filter((note) =>
      [note.title, note.course, note.topic, note.description].join(' ').toLowerCase().includes(term),
    );
  }, [notes, search]);

  const openNote = async (note) => {
    try {
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: note.file_uri, expires_in: 600 });
      window.open(signed_url, '_blank', 'noopener');
    } catch {
      toast({ title: 'Could not open the document', description: 'The file may have been removed.', variant: 'destructive' });
    }
  };

  const keyedTotal = images.filter((image) => keyCounts[image.id]).length;

  return (
    <div>
      <PageHeader
        eyebrow="Anatomy library"
        title="Specimens, plates and course notes"
        description="Every published cadaveric specimen, organised by region and topic. Specimens marked “Keyed” have a numbered answer key — open one and press Practise to be tested on it."
      />

      <Tabs defaultValue="specimens">
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
            <TabsTrigger value="specimens">Specimens</TabsTrigger>
            <TabsTrigger value="notes">Lecture notes</TabsTrigger>
          </TabsList>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search structures or topics"
                className="h-9 w-full pl-8 text-[13px] sm:w-[220px]"
              />
            </div>
            <Select value={region} onValueChange={(value) => setSearchParams(value === 'all' ? {} : { region: value })}>
              <SelectTrigger className="h-9 w-full text-[13px] sm:w-[170px]">
                <SelectValue placeholder="All regions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All regions</SelectItem>
                {REGIONS.map((item) => (
                  <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="h-9 w-full text-[13px] sm:w-[180px]">
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {IMAGE_CATEGORIES.map((item) => (
                  <SelectItem key={item} value={item}>{item}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={difficulty} onValueChange={setDifficulty}>
              <SelectTrigger className="h-9 w-full text-[13px] sm:w-[140px]">
                <SelectValue placeholder="All levels" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All levels</SelectItem>
                {DIFFICULTIES.map((item) => (
                  <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={access} onValueChange={setAccess}>
              <SelectTrigger className="h-9 w-full text-[13px] sm:w-[120px]">
                <SelectValue placeholder="All access" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All access</SelectItem>
                {ACCESS_TIERS.map((item) => (
                  <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <button
              type="button"
              onClick={() => setKeyedOnly((v) => !v)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-[12.5px] transition-colors ${
                keyedOnly ? 'border-primary bg-primary text-primary-foreground' : 'border-input hover:bg-secondary'
              }`}
            >
              <Timer className="h-3.5 w-3.5" /> Keyed only
            </button>
          </div>
        </div>

        <TabsContent value="specimens">
          {!loading ? (
            <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              {filteredImages.length} specimen{filteredImages.length === 1 ? '' : 's'} · {keyedTotal} keyed for practice
            </p>
          ) : null}
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((key) => (
                <div key={key} className="h-[260px] animate-pulse rounded-lg border border-border bg-card" />
              ))}
            </div>
          ) : filteredImages.length ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredImages.slice(0, shown).map((image) => {
                  const keyed = keyCounts[image.id] || 0;
                  return (
                    <Link key={image.id} to={`/library/${image.id}`} className="group overflow-hidden rounded-lg border border-border bg-card transition-colors hover:border-primary/40">
                      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                        <Image
                          src={image.file_url}
                          alt={image.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                        <span className="absolute left-2.5 top-2.5 rounded bg-black/60 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-white/90 backdrop-blur">
                          {regionName(image.region)}
                        </span>
                        {keyed ? (
                          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded bg-primary px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-primary-foreground">
                            <Timer className="h-3 w-3" /> Keyed · {keyed} structures
                          </span>
                        ) : null}
                      </div>
                      <div className="p-4">
                        <p className="eyebrow">{image.category || 'Specimen'}</p>
                        <h3 className="mt-1.5 text-[14px] font-semibold leading-snug">{image.title}</h3>
                        <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-muted-foreground">{image.topic || image.description}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
              {shown < filteredImages.length ? (
                <div className="mt-6 flex justify-center">
                  <Button variant="outline" onClick={() => setShown((n) => n + PAGE_SIZE)}>
                    Show more ({filteredImages.length - shown} left)
                  </Button>
                </div>
              ) : null}
            </>
          ) : (
            <EmptyState
              icon={Images}
              title="No specimens match this filter"
              description="Try another region or category, or turn off “Keyed only”."
            />
          )}
        </TabsContent>

        <TabsContent value="notes">
          {loading ? (
            <div className="h-24 animate-pulse rounded-lg border border-border bg-card" />
          ) : filteredNotes.length ? (
            <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
              {filteredNotes.map((note) => (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => openNote(note)}
                  className="flex w-full items-center gap-4 p-4 text-left transition-colors hover:bg-secondary/50"
                >
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded border border-border bg-secondary">
                    <FileText className="h-4 w-4 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-medium">{note.title}</p>
                    <p className="mt-0.5 truncate font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                      {[note.course, regionName(note.region), note.level].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </button>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={FileText}
              title="No lecture notes published yet"
              description="Approved PDFs, presentations and practical manuals appear here once the administrator uploads them."
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
