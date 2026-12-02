import { useEffect, useState } from 'react';
import { Crosshair, Layers, ScanEye } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Image } from '@/components/ui/image';
import { regionName } from '@/lib/anatomy';
import { cn } from '@/lib/utils';

export default function SpecimenTeaser({ reducedMotion = false }) {
  const [demo, setDemo] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let alive = true;
    base44.functions
      .invoke('getLandingDemo')
      .then(({ data }) => {
        if (!alive || !data?.image || !data?.pins?.length) return;
        setDemo(data);
        setActiveId(data.pins[0].id);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (reducedMotion || paused || !demo?.pins?.length) return undefined;
    const timer = window.setInterval(() => {
      setActiveId((current) => {
        const index = demo.pins.findIndex((pin) => pin.id === current);
        return demo.pins[(index + 1) % demo.pins.length].id;
      });
    }, 2600);
    return () => window.clearInterval(timer);
  }, [demo, reducedMotion, paused]);

  if (!demo?.pins?.length) return null;

  const active = demo.pins.find((pin) => pin.id === activeId) || demo.pins[0];

  return (
    <div>
      <p className="eyebrow mb-2">A numbered station</p>

      <div className="w-full overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
            {demo.pins.length} numbered points
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-primary">
            <ScanEye className="h-3 w-3" /> Live identification
          </span>
        </div>

        <div className="specimen-plate relative aspect-[4/3] w-full overflow-hidden">
          <Image
            src={demo.image.file_url}
            alt={demo.image.title}
            className="absolute inset-0 h-full w-full object-cover"
            fittingType="fill"
          />

          {demo.pins.map((pin) => {
            const isActive = pin.id === active.id;
            return (
              <button
                key={pin.id}
                type="button"
                onPointerEnter={() => {
                  setActiveId(pin.id);
                  setPaused(true);
                }}
                onClick={() => {
                  setActiveId(pin.id);
                  setPaused(true);
                }}
                className={cn(
                  'absolute grid h-[22px] w-[22px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border font-mono text-[10px] font-semibold text-white shadow-[0_2px_12px_rgba(0,0,0,0.55)] transition-colors',
                  isActive ? 'z-20 border-white bg-primary ring-2 ring-white' : 'z-10 border-white/80 bg-destructive/90',
                )}
                style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }}
                aria-label={`Point ${pin.number}`}
              >
                {pin.number}
                {isActive ? (
                  <span className="pointer-events-none absolute inset-0 animate-ping rounded-full border border-white/70" />
                ) : null}
              </button>
            );
          })}

          <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-3">
            <div className="rounded-md border border-white/15 bg-black/55 px-2.5 py-1.5 backdrop-blur-sm">
              <p className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-white/60">
                {regionName(demo.image.region) || 'Specimen'}
              </p>
              <p className="mt-0.5 text-[12.5px] font-medium text-white">
                {active.number}. {active.structure}
              </p>
            </div>
            <div className="rounded-md border border-white/15 bg-black/55 px-2 py-1.5 text-right backdrop-blur-sm">
              <p className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-white/60">Answer key</p>
              <p className="mt-0.5 font-mono text-[11px] text-teal-300">approved</p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 px-4 py-2.5">
          <span className="truncate font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
            {demo.image.title}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
            <Crosshair className="h-3 w-3" /> Point-accurate
          </span>
          <span className="hidden shrink-0 items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground sm:inline-flex">
            <Layers className="h-3 w-3" /> Unlabelled
          </span>
        </div>
      </div>

      <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">
        Tap a point to reveal its structure — the same interaction you get in every practice station.
      </p>
    </div>
  );
}
