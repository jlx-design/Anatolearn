import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Play } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { REGIONS, regionName } from '@/lib/anatomy';
import AnatomyViewer from '@/components/anatomy/AnatomyViewer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

export default function ImageStudy() {
  const { imageId } = useParams();
  const navigate = useNavigate();
  const [image, setImage] = useState(null);
  const [pins, setPins] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const record = await base44.entities.AnatomicalImage.get(imageId);
        const { items } = await base44.entities.Pin.filter({ image_id: imageId, status: 'approved' }, { sort: 'number', limit: 60 });
        if (!active) return;
        setImage(record);
        setPins(items || []);
        setSelectedId(items?.[0]?.id || null);
      } catch {
        if (active) setMissing(true);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [imageId]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-[420px] w-full" />
      </div>
    );
  }

  if (missing || !image) {
    return (
      <div className="py-20 text-center">
        <p className="eyebrow">Not found</p>
        <h1 className="mt-2 text-xl font-semibold">This specimen is no longer available</h1>
        <Button asChild variant="outline" className="mt-6"><Link to="/library">Back to the library</Link></Button>
      </div>
    );
  }

  const selected = pins.find((pin) => pin.id === selectedId) || null;
  const region = REGIONS.find((item) => item.id === image.region);

  return (
    <div>
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="mb-4 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" /> Library
      </button>

      <div className="mb-5 flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="eyebrow">{regionName(image.region)}{image.topic ? ` · ${image.topic}` : ''}</p>
          <h1 className="mt-1.5 text-[24px] font-semibold tracking-[-0.02em]">{image.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="rounded font-mono text-[9.5px] uppercase tracking-[0.12em]">{image.category || 'Specimen'}</Badge>
            <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">{pins.length} identification points</span>
          </div>
        </div>
        <Button asChild className="gap-2">
          <Link to={`/practice/${image.id}`}>
            <Play className="h-3.5 w-3.5" /> Practise this specimen
          </Link>
        </Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div>
          <AnatomyViewer
            src={image.file_url}
            alt={image.title}
            pins={pins}
            activePinId={selectedId}
            onPinClick={(pin) => setSelectedId(pin.id)}
          />
          <p className="mt-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
            Drag to pan · scroll or pinch to zoom · tap a pin for its anatomy
          </p>
        </div>

        <aside className="space-y-4">
          {selected ? (
            <div className="rounded-lg border border-border bg-card">
              <div className="flex items-center gap-3 border-b border-border p-4">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-destructive font-mono text-[11px] text-destructive-foreground">
                  {selected.number}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold leading-tight">{selected.structure}</p>
                  <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">{selected.category || 'Structure'}</p>
                </div>
              </div>
              <div className="space-y-3.5 p-4 text-[12.5px] leading-relaxed">
                {selected.explanation ? (
                  <div>
                    <p className="eyebrow mb-1">Anatomy</p>
                    <p className="text-foreground/90">{selected.explanation}</p>
                  </div>
                ) : null}
                {selected.relationships ? (
                  <div>
                    <p className="eyebrow mb-1">Relations</p>
                    <p className="text-foreground/90">{selected.relationships}</p>
                  </div>
                ) : null}
                {selected.clinical_relevance ? (
                  <div>
                    <p className="eyebrow mb-1">Clinical relevance</p>
                    <p className="text-foreground/90">{selected.clinical_relevance}</p>
                  </div>
                ) : null}
                {selected.accepted_answers?.length ? (
                  <div>
                    <p className="eyebrow mb-1">Also accepted</p>
                    <p className="text-muted-foreground">{selected.accepted_answers.join(' · ')}</p>
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-border p-5 text-[13px] text-muted-foreground">
              No approved identification pins on this specimen yet.
            </div>
          )}

          {image.learning_objectives ? (
            <div className="rounded-lg border border-border bg-card p-4">
              <p className="eyebrow mb-1.5">Learning objectives</p>
              <p className="text-[12.5px] leading-relaxed text-foreground/90">{image.learning_objectives}</p>
            </div>
          ) : null}

          <div className="rounded-lg border border-border bg-card">
            <div className="border-b border-border px-4 py-3">
              <p className="eyebrow">Identification key</p>
            </div>
            <div className="max-h-[320px] overflow-y-auto">
              {pins.length ? (
                pins.map((pin) => (
                  <button
                    key={pin.id}
                    type="button"
                    onClick={() => setSelectedId(pin.id)}
                    className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                      selectedId === pin.id ? 'bg-secondary' : 'hover:bg-secondary/50'
                    }`}
                  >
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-border font-mono text-[9.5px]">{pin.number}</span>
                    <span className="min-w-0 flex-1 truncate text-[12.5px]">{pin.structure}</span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  </button>
                ))
              ) : (
                <p className="px-4 py-5 text-[12.5px] text-muted-foreground">Nothing published for this plate yet.</p>
              )}
            </div>
          </div>

          {image.reference_info ? (
            <div className="rounded-lg border border-border bg-card p-4">
              <p className="eyebrow mb-1.5">Reference</p>
              <p className="text-[12px] leading-relaxed text-muted-foreground">{image.reference_info}</p>
            </div>
          ) : null}

          {image.source_title || image.attribution || image.licence ? (
            <div className="rounded-lg border border-border bg-card p-4">
              <p className="eyebrow mb-1.5">Source & licence</p>
              {image.source_title ? (
                <p className="text-[12px] font-medium leading-snug">
                  {image.source_url ? (
                    <a href={image.source_url} target="_blank" rel="noreferrer" className="underline decoration-dotted underline-offset-2 hover:text-primary">
                      {image.source_title}
                    </a>
                  ) : (
                    image.source_title
                  )}
                </p>
              ) : null}
              {image.attribution ? (
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{image.attribution}</p>
              ) : null}
              {image.licence ? (
                <p className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">{image.licence}</p>
              ) : null}
            </div>
          ) : null}

          {region ? (
            <div className="rounded-lg border border-border bg-card p-4">
              <p className="eyebrow mb-2">Topics in {region.name}</p>
              <div className="flex flex-wrap gap-1.5">
                {region.topics.map((topic) => (
                  <span key={topic} className="rounded border border-border px-2 py-1 text-[11px] text-muted-foreground">{topic}</span>
                ))}
              </div>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
