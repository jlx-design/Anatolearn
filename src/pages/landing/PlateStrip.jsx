import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { STRIP } from '@/pages/landing/media';

export default function PlateStrip({ reduced }) {
  const items = useMemo(() => [...STRIP, ...STRIP], []);
  return (
    <div className="relative overflow-hidden py-2 [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
      <motion.div
        className="flex w-max gap-4"
        animate={reduced ? undefined : { x: ['0%', '-50%'] }}
        transition={reduced ? undefined : { duration: 60, ease: 'linear', repeat: Infinity }}
      >
        {items.map((plate, index) => (
          <figure
            key={`${plate.src}-${index}`}
            className="group relative h-[200px] w-[260px] shrink-0 overflow-hidden rounded-2xl sm:h-[230px] sm:w-[300px]"
            style={{ background: '#ffffff' }}
          >
            <img src={plate.src} alt={plate.title} loading="lazy" className="h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105" />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-4 pb-3 pt-10">
              <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-teal-200/80">{plate.label}</p>
              <p className="mt-0.5 text-[13px]" style={{ color: '#f7f4ee' }}>{plate.title}</p>
            </figcaption>
          </figure>
        ))}
      </motion.div>
    </div>
  );
}
