import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FlaskConical, Play } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { REGIONS, regionName } from '@/lib/anatomy';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import { Image } from '@/components/ui/image';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export default function Lab() {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    base44.entities.AnatomicalImage.filter({ status: 'published' }, { sort: '-created_date', limit: 80 })
      .then((page) => {
        if (!active) return;
        setImages(page.items || []);
        setLoading(false);
      })
      .catch(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const grouped = useMemo(() => {
    return REGIONS.map((region) => ({
      ...region,
      images: images.filter((image) => image.region === region.id && (image.pin_count || 0) > 0),
    })).filter((region) => region.images.length);
  }, [images]);

  const unassigned = images.filter((image) => !REGIONS.some((region) => region.id === image.region) && (image.pin_count || 0) > 0);

  return (
    <div>
      <PageHeader
        eyebrow="Practical lab"
        title="Region-by-region spotting"
        description="Work through each region the way a practical examination does: one specimen at a time, numbered pins only, answers on submission. Zoom in — small structures are deliberately not enlarged for you."
      />

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-6 w-40" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((key) => <Skeleton key={key} className="h-[220px]" />)}
          </div>
        </div>
      ) : grouped.length || unassigned.length ? (
        <div className="space-y-9">
          {[...grouped, ...(unassigned.length ? [{ id: 'other', name: 'Other regions', images: unassigned }] : [])].map((region) => (
            <section key={region.id}>
              <div className="mb-3 flex items-end justify-between border-b border-border pb-2">
                <div>
                  <p className="eyebrow">{region.images.length} specimen{region.images.length === 1 ? '' : 's'}</p>
                  <h2 className="mt-1 text-[17px] font-semibold tracking-tight">{region.name}</h2>
                </div>
                <Link to={`/library?region=${region.id}`} className="text-[12px] font-medium text-primary hover:underline">Read the notes</Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {region.images.map((image) => (
                  <div key={image.id} className="group overflow-hidden rounded-lg border border-border bg-card">
                    <Link to={`/library/${image.id}`} className="block">
                      <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                        <Image src={image.file_url} alt={image.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                        <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-white/90 backdrop-blur">
                          {image.pin_count} pins
                        </span>
                      </div>
                    </Link>
                    <div className="p-4">
                      <p className="eyebrow">{image.category || 'Specimen'}</p>
                      <h3 className="mt-1.5 text-[13.5px] font-semibold leading-snug">{image.title}</h3>
                      <div className="mt-3 flex gap-2">
                        <Button asChild size="sm" className="h-8 flex-1 gap-1.5">
                          <Link to={`/practice/${image.id}`}><Play className="h-3 w-3" /> Practise</Link>
                        </Button>
                        <Button asChild size="sm" variant="outline" className="h-8">
                          <Link to={`/library/${image.id}`}>Study</Link>
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={FlaskConical}
          title="The lab is awaiting its first specimen"
          description="Published specimens with approved identification pins appear here automatically, grouped by anatomical region."
          action={<Button asChild variant="outline"><Link to="/library">Open the library</Link></Button>}
        />
      )}

      {images.some((image) => (image.pin_count || 0) === 0) ? (
        <p className="mt-8 border-t border-border pt-4 text-[12px] text-muted-foreground">
          Some published plates are still being annotated and appear in the library only until their pins are approved.
        </p>
      ) : null}
      {!images.length && !loading ? (
        <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          Regions: {REGIONS.map((region) => region.name).join(' · ')}
        </p>
      ) : null}
      <p className="sr-only">{regionName('upper_limb')}</p>
    </div>
  );
}
