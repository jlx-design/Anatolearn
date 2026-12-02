import { GraduationCap } from 'lucide-react';
import Logo from '@/components/brand/Logo';
import { OWNER_AFFILIATION, OWNER_NAME, OWNER_ROLE } from '@/lib/brand';
import Reveal from '@/pages/landing/Reveal';
import { SERIF } from '@/pages/landing/media';

export default function FounderSection({ reduced }) {
  return (
    <section id="founder" className="mx-auto w-full max-w-[1240px] px-5 pb-24 sm:px-8">
      <Reveal reduced={reduced} className="grid gap-10 rounded-3xl p-8 sm:p-12 lg:grid-cols-[auto_1fr] lg:items-start border border-black/[0.08] bg-white shadow-[0_1px_0_rgba(20,32,29,0.04),0_12px_32px_-18px_rgba(20,32,29,0.18)]">
        <div className="flex items-center gap-4 lg:flex-col lg:items-start">
          <Logo size="xl" />
          <div>
            <p className="text-[15px] font-medium">{OWNER_NAME}</p>
            <p className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.18em]" style={{ color: 'rgba(20,32,29,0.5)' }}>{OWNER_ROLE}</p>
            <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.18em]" style={{ color: 'rgba(20,32,29,0.5)' }}>
              <GraduationCap className="h-3 w-3" /> {OWNER_AFFILIATION}
            </p>
          </div>
        </div>
        <blockquote>
          <p className="text-[clamp(1.35rem,2.4vw,1.9rem)] leading-[1.35] tracking-[-0.01em]" style={SERIF}>
            “Built by a student who watched classmates lose marks in the spotter, not from lack of study, but from lack of realistic practice.”
          </p>
        </blockquote>
        <div className="lg:col-span-2" style={{ borderTop: '1px solid rgba(20,32,29,0.1)', paddingTop: 28 }}>
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-teal-700/80">About the author</p>
          <p className="mt-3 max-w-[72ch] text-[15px] leading-[1.75]" style={{ color: 'rgba(20,32,29,0.78)' }}>
            <span className="font-medium" style={{ color: '#14201d' }}>Joshua Likem Nyoape</span> is a student at the University of Ghana
            and the founder of JLn Organization. He designed and built JLn Anatolearn to close the gap between reading anatomy and
            recognising it under exam conditions — giving every student realistic, timed practice on real cadaveric specimens,
            marked the way an examiner would mark it. His aim is simple: that no student loses marks in the practical examination
            for want of a lab to rehearse in.
          </p>
        </div>
      </Reveal>
    </section>
  );
}
