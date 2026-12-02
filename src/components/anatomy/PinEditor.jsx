import { useEffect, useRef, useState } from 'react';
import { Move, Plus } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { cn } from '@/lib/utils';

export default function PinEditor({ src, pins, onChange, activeId, onActivate }) {
  const frameRef = useRef(null);
  const imageRef = useRef(null);
  const pinsRef = useRef(pins);
  pinsRef.current = pins;
  const dragRef = useRef(null);
  const [draggingId, setDraggingId] = useState(null);

  useEffect(() => () => {
    dragRef.current = null;
  }, []);

  // Measure against the rendered photograph itself (not the padded frame), so a
  // letterboxed or fitted image still maps the click to the correct pixel.
  const positionFrom = (clientX, clientY) => {
    const rect = (imageRef.current || frameRef.current).getBoundingClientRect();
    return {
      x: Math.min(0.99, Math.max(0.01, (clientX - rect.left) / rect.width)),
      y: Math.min(0.99, Math.max(0.01, (clientY - rect.top) / rect.height)),
    };
  };

  const addPin = (event) => {
    if (dragRef.current?.moved) return;
    const { x, y } = positionFrom(event.clientX, event.clientY);
    const tempId = `new-${Date.now()}`;
    onChange([
      ...pinsRef.current,
      {
        tempId,
        number: pinsRef.current.length + 1,
        x,
        y,
        prompt: 'Identify the structure indicated.',
        structure: '',
        accepted_answers: [],
        category: 'Other',
        explanation: '',
        relationships: '',
        clinical_relevance: '',
        confidence: null,
        needs_review: true,
      },
    ]);
    onActivate?.(tempId);
  };

  const startDrag = (event, pin) => {
    event.stopPropagation();
    event.preventDefault();
    const id = pin.tempId || pin.id;
    onActivate?.(id);
    dragRef.current = { id, moved: false };
    setDraggingId(id);

    const move = (moveEvent) => {
      if (dragRef.current) dragRef.current.moved = true;
      const { x, y } = positionFrom(moveEvent.clientX, moveEvent.clientY);
      onChange(pinsRef.current.map((item) => ((item.tempId || item.id) === id ? { ...item, x, y } : item)));
    };

    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      setDraggingId(null);
      window.setTimeout(() => {
        dragRef.current = null;
      }, 120);
    };

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  return (
    <div className="space-y-2">
      <div
        ref={frameRef}
        onClick={addPin}
        className="specimen-plate relative w-full cursor-crosshair overflow-hidden rounded-lg border border-border"
        style={{ touchAction: 'none' }}
      >
        <Image ref={imageRef} src={src} alt="Specimen being annotated" className="pointer-events-none block w-full select-none" fittingType="fit" draggable={false} />
        {pins.map((pin, index) => {
          const id = pin.tempId || pin.id || String(index + 1);
          const isActive = activeId === id;
          return (
            <button
              key={id}
              type="button"
              onClick={(event) => event.stopPropagation()}
              onPointerDown={(event) => startDrag(event, pin)}
              className={cn(
                'absolute grid h-[22px] w-[22px] cursor-move place-items-center rounded-full border border-white/80 font-mono text-[10px] font-medium leading-none text-white shadow-[0_2px_10px_rgba(0,0,0,0.45)]',
                isActive ? 'z-20 bg-primary ring-2 ring-white' : 'z-10 bg-destructive',
                draggingId === id && 'opacity-80',
              )}
              style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%`, transform: 'translate(-50%, -50%)' }}
              aria-label={`Pin ${index + 1}`}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5"><Plus className="h-3 w-3" /> Click specimen to add a pin</span>
        <span className="inline-flex items-center gap-1.5"><Move className="h-3 w-3" /> Drag a pin to reposition</span>
      </div>
    </div>
  );
}
