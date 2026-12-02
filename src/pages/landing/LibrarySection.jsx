import PlateStrip from '@/pages/landing/PlateStrip';
import { SERIF } from '@/pages/landing/media';

export default function LibrarySection({ reduced, counts }) {
  return (
    <section id="library" className="py-14" style={{ borderTop: '1px solid rgba(20,32,29,0.08)', borderBottom: '1px solid rgba(20,32,29,0.08)' }}>
      <div className="mx-auto mb-8 flex w-full max-w-[1240px] flex-col gap-3 px-5 sm:flex-row sm:items-end sm:justify-between sm:px-8">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-teal-700/80">The specimen room</p>
          <h2 className="mt-3 max-w-[22ch] text-[clamp(1.9rem,3.6vw,2.9rem)] leading-[1.05] tracking-[-0.02em]" style={SERIF}>
            {counts ? counts.plates : 'Over 160'} real dissections, every region, every layer.
          </h2>
        </div>
        <p className="max-w-[38ch] text-[14px] leading-relaxed" style={{ color: 'rgba(20,32,29,0.6)' }}>
          Superficial to deep, filed by region and system, with the source and licence credited on every plate.
        </p>
      </div>
      <PlateStrip reduced={reduced} />
    </section>
  );
}
