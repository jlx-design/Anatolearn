import { useEffect, useRef, useState } from 'react';
import { Crosshair, Maximize2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { cn } from '@/lib/utils';

const MIN_SCALE = 1;
const MAX_SCALE = 6;

export default function AnatomyViewer({
  src,
  alt = 'Anatomical specimen',
  pins = [],
  activePinId,
  onPinClick,
  showPins = true,
  className,
  draft = null,
  onDraftChange,
  draftLabel = 'Your marker',
  concealNames = false,
}) {
  const frameRef = useRef(null);
  const imageRef = useRef(null);
  const draftDrag = useRef(false);
  const [view, setView] = useState({ scale: 1, x: 0, y: 0 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const pointers = useRef(new Map());
  const gesture = useRef(null);
  const [dragging, setDragging] = useState(false);

  const clampView = (next) => {
    const frame = frameRef.current;
    const width = frame?.clientWidth || 0;
    const height = frame?.clientHeight || 0;
    const maxX = ((next.scale - 1) * width) / 2;
    const maxY = ((next.scale - 1) * height) / 2;
    return {
      scale: next.scale,
      x: Math.max(-maxX, Math.min(maxX, next.x)),
      y: Math.max(-maxY, Math.min(maxY, next.y)),
    };
  };

  const zoom = (factor, clientX, clientY) => {
    setView((prev) => {
      const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, prev.scale * factor));
      const ratio = scale / prev.scale;
      let { x, y } = prev;
      if (clientX != null && frameRef.current) {
        const rect = frameRef.current.getBoundingClientRect();
        const cx = clientX - rect.left - rect.width / 2;
        const cy = clientY - rect.top - rect.height / 2;
        x = cx - (cx - prev.x) * ratio;
        y = cy - (cy - prev.y) * ratio;
      } else {
        x = prev.x * ratio;
        y = prev.y * ratio;
      }
      return clampView({ scale, x, y });
    });
  };

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return undefined;
    const handleWheel = (event) => {
      event.preventDefault();
      zoom(event.deltaY < 0 ? 1.14 : 1 / 1.14, event.clientX, event.clientY);
    };
    frame.addEventListener('wheel', handleWheel, { passive: false });
    return () => frame.removeEventListener('wheel', handleWheel);
  }, []);

  const handlePointerDown = (event) => {
    if (event.target.closest('[data-pin]') || event.target.closest('[data-draft]')) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 1) {
      gesture.current = {
        mode: 'pan',
        startX: event.clientX,
        startY: event.clientY,
        baseX: viewRef.current.x,
        baseY: viewRef.current.y,
        moved: 0,
      };
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = {
        mode: 'pinch',
        distance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        baseScale: viewRef.current.scale,
      };
    }
    setDragging(true);
  };

  const handlePointerMove = (event) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const current = gesture.current;
    if (!current) return;

    if (current.mode === 'pinch' && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, current.baseScale * (distance / current.distance)));
      setView((prev) => clampView({ ...prev, scale }));
      return;
    }

    if (current.mode === 'pan' && pointers.current.size === 1) {
      const dx = event.clientX - current.startX;
      const dy = event.clientY - current.startY;
      current.moved = Math.hypot(dx, dy);
      setView(clampView({ scale: viewRef.current.scale, x: current.baseX + dx, y: current.baseY + dy }));
    }
  };

  const handlePointerEnd = (event) => {
    const current = gesture.current;
    const isTap = current?.mode === 'pan' && (current.moved || 0) < 6 && pointers.current.size === 1;
    pointers.current.delete(event.pointerId);
    if (pointers.current.size === 0) {
      gesture.current = null;
      setDragging(false);
      if (isTap && onDraftChange) {
        const point = normalizedPoint(event.clientX, event.clientY);
        if (point) onDraftChange(point);
      }
    } else if (pointers.current.size === 1) {
      const [remaining] = [...pointers.current.values()];
      gesture.current = {
        mode: 'pan',
        startX: remaining.x,
        startY: remaining.y,
        baseX: viewRef.current.x,
        baseY: viewRef.current.y,
      };
    }
  };

  const normalizedPoint = (clientX, clientY) => {
    const element = imageRef.current;
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (clientY - rect.top) / rect.height)),
    };
  };

  const reset = () => setView({ scale: 1, x: 0, y: 0 });

  const enterFullscreen = () => {
    if (!frameRef.current) return;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else frameRef.current.requestFullscreen?.();
  };

  return (
    <div
      ref={frameRef}
      className={cn(
        'specimen-plate relative w-full overflow-hidden rounded-lg border border-border',
        dragging ? 'cursor-grabbing' : 'cursor-grab',
        className,
      )}
      style={{ touchAction: 'none' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
    >
      <div
        ref={imageRef}
        className="relative w-full origin-center will-change-transform"
        style={{
          transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.scale})`,
          transition: dragging ? 'none' : 'transform 140ms ease-out',
        }}
      >
        <Image
          src={src}
          alt={alt}
          className="pointer-events-none block w-full select-none"
          fittingType="fit"
          draggable={false}
        />
        {showPins ? (
          <div className="absolute inset-0">
            {pins.map((pin) => {
              const id = pin.id || pin.tempId || String(pin.number);
              const isActive = activePinId === id;
              return (
                <button
                  key={id}
                  data-pin
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onPinClick?.(pin);
                  }}
                  className={cn(
                    'absolute grid place-items-center rounded-full border font-mono text-[10px] font-medium leading-none shadow-[0_2px_10px_rgba(0,0,0,0.45)] transition-colors',
                    isActive
                      ? 'z-20 border-white bg-primary text-primary-foreground ring-2 ring-white'
                      : 'z-10 border-white/80 bg-destructive text-destructive-foreground hover:bg-destructive/90',
                    isActive ? 'h-[26px] w-[26px]' : 'h-[22px] w-[22px]',
                  )}
                  style={{
                    left: `${pin.x * 100}%`,
                    top: `${pin.y * 100}%`,
                    transform: `translate(-50%, -50%) scale(${1 / view.scale})`,
                  }}
                  aria-label={concealNames ? `Point ${pin.number}` : `Pin ${pin.number}${pin.structure ? `: ${pin.structure}` : ''}`}
                >
                  {pin.number}
                </button>
              );
            })}
          </div>
        ) : null}

        {draft && onDraftChange ? (
          <button
            data-draft
            type="button"
            aria-label={draftLabel}
            onPointerDown={(event) => {
              event.stopPropagation();
              draftDrag.current = true;
              event.currentTarget.setPointerCapture?.(event.pointerId);
            }}
            onPointerMove={(event) => {
              if (!draftDrag.current) return;
              event.stopPropagation();
              const point = normalizedPoint(event.clientX, event.clientY);
              if (point) onDraftChange(point);
            }}
            onPointerUp={(event) => {
              draftDrag.current = false;
              event.stopPropagation();
            }}
            onPointerCancel={() => {
              draftDrag.current = false;
            }}
            onClick={(event) => event.stopPropagation()}
            className="absolute z-30 grid h-[26px] w-[26px] place-items-center rounded-full border-2 border-white bg-teal-500 text-white shadow-[0_2px_12px_rgba(0,0,0,0.55)]"
            style={{
              left: `${draft.x * 100}%`,
              top: `${draft.y * 100}%`,
              transform: `translate(-50%, -50%) scale(${1 / view.scale})`,
              touchAction: 'none',
              cursor: 'grab',
            }}
          >
            <Crosshair className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      <div className="absolute bottom-3 right-3 z-30 flex items-center gap-1 rounded-md border border-white/15 bg-black/60 p-1 text-white backdrop-blur">
        <button
          type="button"
          onClick={() => zoom(1 / 1.3)}
          className="grid h-7 w-7 place-items-center rounded hover:bg-white/10"
          aria-label="Zoom out"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <span className="px-1 font-mono text-[10px] tabular-nums text-white/70">{Math.round(view.scale * 100)}%</span>
        <button
          type="button"
          onClick={() => zoom(1.3)}
          className="grid h-7 w-7 place-items-center rounded hover:bg-white/10"
          aria-label="Zoom in"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
        <span className="mx-0.5 h-4 w-px bg-white/20" />
        <button
          type="button"
          onClick={reset}
          className="grid h-7 w-7 place-items-center rounded hover:bg-white/10"
          aria-label="Reset view"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={enterFullscreen}
          className="grid h-7 w-7 place-items-center rounded hover:bg-white/10"
          aria-label="Full screen"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
