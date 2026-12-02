import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import Reveal from '@/pages/landing/Reveal';
import { SERIF } from '@/pages/landing/media';

export default function RegionsSection({ user, reduced, regions }) {
  return (
    <section className="mx-auto w-full max-w-[1240px] px-5 pb-24 sm:px-8">
      <Reveal reduced={reduced}>
        <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-teal-700/80">Index of regions</p>
      </Reveal>
      <ol className="mt-6" style={{ borderTop: '1px solid rgba(20,32,29,0.12)' }}>
        {regions.map((region, index) => (
          <li key={region.id}>
            <Link
              to={user ? `/library?region=${region.id}` : '/register'}
              className="group flex items-center gap-6 py-5 transition-colors sm:gap-10"
              style={{ borderBottom: '1px solid rgba(20,32,29,0.12)' }}
            >
              <span className="w-8 font-mono text-[11px] tabular-nums" style={{ color: 'rgba(20,32,29,0.35)' }}>
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="flex-1 text-[clamp(1.4rem,3vw,2.3rem)] leading-none tracking-[-0.02em] transition-transform duration-500 group-hover:translate-x-2" style={SERIF}>
                {region.name}
              </span>
              <span className="hidden max-w-[40ch] truncate text-[13px] md:block" style={{ color: 'rgba(20,32,29,0.45)' }}>
                {region.topics.slice(0, 4).join(' · ')}
              </span>
              <ArrowUpRight className="h-5 w-5 shrink-0 opacity-30 transition-all group-hover:rotate-45 group-hover:text-teal-700 group-hover:opacity-100" />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
