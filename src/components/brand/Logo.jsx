import { BRAND_NAME, OFFICIAL_LOGO_URL } from '@/lib/brand';
import { cn } from '@/lib/utils';

const SIZES = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-14 w-14',
  xl: 'h-20 w-20',
};

function Crest({ className }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label={`${BRAND_NAME} mark`}>
      <rect x="1" y="1" width="62" height="62" rx="16" fill="currentColor" opacity="0.09" />
      <rect x="6.5" y="6.5" width="51" height="51" rx="13" stroke="currentColor" strokeOpacity="0.4" fill="none" />
      <path d="M32 13v38" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.2" strokeDasharray="2 3" />
      <path d="M20 20h24" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.2" strokeDasharray="2 3" />
      <circle cx="32" cy="32" r="12.5" stroke="currentColor" strokeWidth="1.8" fill="none" />
      <circle cx="32" cy="32" r="3.4" fill="currentColor" />
      <path d="M32 14.5v5.5M32 44v5.5M14.5 32H20M44 32h5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M40 25.5v9.2c0 2.6-1.9 4.3-4.6 4.3-2.1 0-3.6-1-4.4-2.4" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export default function Logo({ size = 'md', withWordmark = false, className, wordmarkClassName }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      {OFFICIAL_LOGO_URL ? (
        <img
          src={OFFICIAL_LOGO_URL}
          alt={`${BRAND_NAME} logo`}
          className={cn('rounded-[22%] object-contain', SIZES[size])}
        />
      ) : (
        <span className={cn('grid place-items-center text-foreground', SIZES[size])}>
          <Crest className="h-full w-full" />
        </span>
      )}
      {withWordmark ? (
        <span className={cn('leading-tight', wordmarkClassName)}>
          <span className="block font-heading text-[13.5px] font-semibold tracking-tight">{BRAND_NAME}</span>
          <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">Applied anatomy</span>
        </span>
      ) : null}
    </span>
  );
}
