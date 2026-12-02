import { useEffect, useState } from 'react';
import { BONE, HERO_PINS, HERO_PLATE, INK, SERIF, STATION_SECONDS } from '@/pages/landing/media';

function useCountdown(active) {
  const [left, setLeft] = useState(STATION_SECONDS);
  useEffect(() => {
    if (!active) return undefined;
    const id = window.setInterval(() => setLeft((s) => (s <= 1 ? STATION_SECONDS : s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [active]);
  return left;
}

function CountdownRing({ seconds }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const progress = seconds / STATION_SECONDS;
  const urgent = seconds <= 10;
  return (
    <div className="relative grid h-14 w-14 place-items-center">
      <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90">
        <circle cx="28" cy="28" r={r} fill="none" stroke="rgba(20,32,29,0.12)" strokeWidth="3" />
        <circle
          cx="28" cy="28" r={r} fill="none"
          stroke={urgent ? '#ff6b4a' : '#0f766e'}
          strokeWidth="3" strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - progress)}
          style={{ transition: 'stroke-dashoffset 1s linear, stroke 300ms' }}
        />
      </svg>
      <span className="font-mono text-[13px] tabular-nums" style={{ color: urgent ? '#c2410c' : BONE }}>
        {String(seconds).padStart(2, '0')}
      </span>
    </div>
  );
}

export default function StationCard({ reduced }) {
  const seconds = useCountdown(!reduced);
  const [activePin, setActivePin] = useState(2);
  const [typed, setTyped] = useState('');

  useEffect(() => {
    if (reduced) return undefined;
    const id = window.setInterval(() => setActivePin((p) => (p % HERO_PINS.length) + 1), 3200);
    return () => window.clearInterval(id);
  }, [reduced]);

  useEffect(() => {
    if (reduced) return undefined;
    const phrase = 'Name structure ' + activePin + '…';
    let i = 0;
    setTyped('');
    const id = window.setInterval(() => {
      i += 1;
      setTyped(phrase.slice(0, i));
      if (i >= phrase.length) window.clearInterval(id);
    }, 55);
    return () => window.clearInterval(id);
  }, [activePin, reduced]);

  return (
    <div
      className="relative overflow-hidden rounded-[22px] border shadow-[0_40px_90px_-40px_rgba(20,32,29,0.35)]"
      style={{ borderColor: 'rgba(20,32,29,0.14)', background: '#ffffff' }}
    >
      <div className="flex items-center justify-between px-5 py-3.5" style={{ borderBottom: '1px solid rgba(20,32,29,0.1)' }}>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: 'rgba(20,32,29,0.55)' }}>
            Station
          </span>
          <span className="text-[22px] leading-none" style={{ ...SERIF, color: BONE }}>07</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: 'rgba(20,32,29,0.35)' }}>
            / 20
          </span>
        </div>
        <CountdownRing seconds={reduced ? STATION_SECONDS : seconds} />
      </div>

      <div className="relative aspect-[4/3] w-full overflow-hidden bg-black">
        <img
          src={HERO_PLATE.src}
          alt={`Cadaveric dissection: ${HERO_PLATE.caption}`}
          className="absolute inset-0 h-full w-full object-cover"
          loading="eager"
        />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(0,0,0,0.55)_100%)]" />
        {HERO_PINS.map((pin) => {
          const on = pin.n === activePin;
          return (
            <button
              key={pin.n}
              type="button"
              onClick={() => setActivePin(pin.n)}
              aria-label={`Station point ${pin.n}`}
              className="absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full font-mono text-[11px] font-semibold transition-all duration-300"
              style={{
                left: `${pin.x}%`,
                top: `${pin.y}%`,
                width: on ? 30 : 24,
                height: on ? 30 : 24,
                background: on ? '#0f766e' : 'rgba(255,107,74,0.95)',
                color: on ? INK : '#fff',
                border: '2px solid rgba(255,255,255,0.9)',
                boxShadow: on ? '0 0 0 6px rgba(94,234,212,0.25), 0 6px 18px rgba(0,0,0,0.6)' : '0 4px 14px rgba(0,0,0,0.6)',
              }}
            >
              {pin.n}
              {on && !reduced ? (
                <span className="pointer-events-none absolute inset-[-8px] animate-ping rounded-full border border-teal-200/60" />
              ) : null}
            </button>
          );
        })}
        <div className="absolute left-4 top-4 rounded-full px-3 py-1 font-mono text-[9.5px] uppercase tracking-[0.2em] backdrop-blur-md" style={{ background: 'rgba(11,15,14,0.6)', color: 'rgba(247,244,238,0.8)' }}>
          Real cadaveric tissue
        </div>
      </div>

      <div className="space-y-3 px-5 py-4">
        <div className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: 'rgba(20,32,29,0.06)', border: '1px solid rgba(20,32,29,0.1)' }}>
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full font-mono text-[11px] font-semibold" style={{ background: '#0f766e', color: INK }}>
            {activePin}
          </span>
          <span className="flex-1 truncate text-[14px]" style={{ color: 'rgba(20,32,29,0.9)' }}>
            {reduced ? 'Name the structure at point 2' : typed}
            <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-[3px] animate-pulse" style={{ background: '#0f766e' }} />
          </span>
          <span className="hidden font-mono text-[9.5px] uppercase tracking-[0.18em] sm:inline" style={{ color: 'rgba(20,32,29,0.4)' }}>
            Enter ↵
          </span>
        </div>
        <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.18em]" style={{ color: 'rgba(20,32,29,0.45)' }}>
          <span>{HERO_PLATE.region} · {HERO_PLATE.caption}</span>
          <span className="hidden sm:inline">Bell in {reduced ? STATION_SECONDS : seconds}s</span>
        </div>
      </div>
    </div>
  );
}
