import { cn } from '@/lib/utils';

export default function StatTile({ label, value, hint, accent = false, className }) {
  return (
    <div className={cn('rounded-lg border border-border bg-card p-4', className)}>
      <p className="eyebrow">{label}</p>
      <p className={cn('mt-2 font-heading text-[24px] font-semibold leading-none tabular-nums', accent && 'text-primary')}>
        {value}
      </p>
      {hint ? <p className="mt-2 text-[11.5px] leading-snug text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
