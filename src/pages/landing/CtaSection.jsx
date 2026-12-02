import { Link } from 'react-router-dom';
import { ArrowRight, Brain } from 'lucide-react';
import Reveal from '@/pages/landing/Reveal';
import { INK, SERIF } from '@/pages/landing/media';

export default function CtaSection({ user, reduced, startHref }) {
  return (
    <section className="mx-auto w-full max-w-[1240px] px-5 pb-20 sm:px-8">
      <Reveal reduced={reduced}>
        <div className="relative overflow-hidden rounded-[32px] px-8 py-16 text-center sm:px-16 sm:py-20" style={{ background: '#0f766e', color: INK }}>
          <Brain className="mx-auto h-8 w-8" strokeWidth={1.4} />
          <h2 className="mx-auto mt-6 max-w-[18ch] text-[clamp(1.76rem,4vw,3.2rem)] leading-[1] tracking-[-0.03em]" style={SERIF}>
            Walk into the spotter having done it before.
          </h2>
          <p className="mx-auto mt-5 max-w-[44ch] text-[15px] leading-relaxed" style={{ color: 'rgba(247,244,238,0.8)' }}>
            Free to start. Built for medicine, dentistry, physiotherapy, nursing and allied health students.
          </p>
          <Link
            to={startHref}
            className="mt-9 inline-flex items-center gap-2 rounded-full px-7 py-4 text-[15px] font-medium transition-transform hover:-translate-y-0.5"
            style={{ background: '#f7f4ee', color: '#14201d' }}
          >
            {user ? 'Open your dashboard' : 'Create your free account'} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Reveal>
    </section>
  );
}
