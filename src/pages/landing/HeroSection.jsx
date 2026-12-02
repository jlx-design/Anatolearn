import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import StationCard from '@/pages/landing/StationCard';
import { BONE, INK, SERIF, STATION_SECONDS } from '@/pages/landing/media';

export default function HeroSection({ user, reduced, counts, startHref, regions }) {
  const stats = [
    { value: counts ? counts.plates : '—', label: 'Cadaveric plates' },
    { value: regions.length, label: 'Body regions' },
    { value: `${STATION_SECONDS}s`, label: 'Per station' },
  ];

  return (
    <section className="mx-auto grid w-full max-w-[1240px] items-center gap-14 px-5 pb-16 pt-8 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:pb-24 lg:pt-14">
      <div>
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.22em]"
          style={{ border: '1px solid rgba(15,118,110,0.28)', color: '#0f766e', background: 'rgba(15,118,110,0.06)' }}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-teal-600" /> Anatomy spotter · steeplechase trainer
        </motion.div>

        <h1 className="mt-7 text-[clamp(2.9rem,7.2vw,6rem)] font-normal leading-[0.94] tracking-[-0.035em]" style={SERIF}>
          {['Sixty seconds.', 'One pin.'].map((line, index) => (
            <motion.span
              key={line}
              className="block"
              initial={reduced ? false : { opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.12, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            >
              {line}
            </motion.span>
          ))}
          <motion.span
            className="block italic"
            style={{ color: '#0f766e' }}
            initial={reduced ? false : { opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.34, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          >
            Name it.
          </motion.span>
        </h1>

        <motion.p
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55, duration: 0.8 }}
          className="mt-7 max-w-[46ch] text-[16.5px] leading-[1.65]"
          style={{ color: 'rgba(20,32,29,0.68)' }}
        >
          Train for the anatomy practical on real cadaveric dissections, not cartoons. Timed stations, numbered
          pins and examiner-style marking, so the first time you see a real spotter isn't on exam day.
        </motion.p>

        <motion.div
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.8 }}
          className="mt-9 flex flex-wrap items-center gap-3"
        >
          <Link
            to={startHref}
            className="group inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-medium transition-transform hover:-translate-y-0.5"
            style={{ background: '#0f766e', color: INK, boxShadow: '0 12px 40px -12px rgba(15,118,110,0.45)' }}
          >
            Start a practice steeplechase
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            to={user ? '/library' : '/login'}
            className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-[15px] transition-colors hover:bg-black/5"
            style={{ border: '1px solid rgba(20,32,29,0.18)', color: BONE }}
          >
            Browse the specimens
          </Link>
        </motion.div>

        <motion.dl
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9, duration: 0.8 }}
          className="mt-12 grid max-w-md grid-cols-3"
          style={{ borderTop: '1px solid rgba(20,32,29,0.12)' }}
        >
          {stats.map((stat, index) => (
            <div key={stat.label} className="pt-5" style={index ? { borderLeft: '1px solid rgba(20,32,29,0.12)', paddingLeft: 20 } : undefined}>
              <dt className="font-mono text-[9.5px] uppercase tracking-[0.2em]" style={{ color: 'rgba(20,32,29,0.45)' }}>{stat.label}</dt>
              <dd className="mt-1.5 text-[30px] leading-none tabular-nums" style={SERIF}>{stat.value}</dd>
            </div>
          ))}
        </motion.dl>
      </div>

      <motion.div
        initial={reduced ? false : { opacity: 0, y: 40, rotate: 1.5 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        transition={{ delay: 0.3, duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        className="relative"
      >
        <div className="absolute -inset-6 -z-10 rounded-[32px] bg-[radial-gradient(closest-side,rgba(15,118,110,0.12),transparent)] blur-2xl" />
        <StationCard reduced={reduced} />
        <p className="mt-3 text-center font-mono text-[9px] uppercase tracking-[0.2em]" style={{ color: 'rgba(20,32,29,0.35)' }}>
          Bassett Collection · Stanford University · CC BY-SA 4.0
        </p>
      </motion.div>
    </section>
  );
}
