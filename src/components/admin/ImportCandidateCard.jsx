import { Check, ImageOff } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { cn } from '@/lib/utils';

export default function ImportCandidateCard({ candidate, selected, onToggle }) {
  const cleared = candidate.commercial_use_allowed && candidate.redistribution_allowed;
  const locked = candidate.already_imported;

  return (
    <button
      type="button"
      onClick={() => !locked && onToggle(candidate)}
      disabled={locked}
      className={cn(
        'group overflow-hidden rounded-lg border bg-card text-left transition-colors',
        selected ? 'border-primary ring-1 ring-primary/40' : 'border-border hover:border-primary/40',
        locked && 'cursor-default opacity-70',
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {candidate.thumbnail_url ? (
          <Image src={candidate.thumbnail_url} alt={candidate.title} className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full place-items-center text-muted-foreground">
            <ImageOff className="h-5 w-5" />
          </div>
        )}
        <span
          className={cn(
            'absolute left-2 top-2 rounded px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em]',
            cleared ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-black',
          )}
        >
          {cleared ? 'Licence cleared' : 'Review licence'}
        </span>
        {locked ? (
          <span className="absolute right-2 top-2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-white">
            In library
          </span>
        ) : (
          <span
            className={cn(
              'absolute right-2 top-2 grid h-5 w-5 place-items-center rounded border border-white/70 bg-black/40 text-white',
              selected && 'border-primary bg-primary',
            )}
          >
            {selected ? <Check className="h-3 w-3" /> : null}
          </span>
        )}
      </div>
      <div className="p-3">
        <p className="line-clamp-2 text-[12.5px] font-medium leading-snug">{candidate.title}</p>
        <p className="mt-1 truncate font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
          {candidate.license_name || 'Licence unknown'}
        </p>
        {candidate.creator ? (
          <p className="mt-1 line-clamp-1 text-[11px] text-muted-foreground">{candidate.creator}</p>
        ) : null}
      </div>
    </button>
  );
}
