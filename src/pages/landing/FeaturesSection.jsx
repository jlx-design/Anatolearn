import { motion } from 'framer-motion';
import { BarChart3, BookOpenCheck, ClipboardCheck, MessageSquareText, ScanSearch, Timer } from 'lucide-react';
import Reveal from '@/pages/landing/Reveal';
import { BENTO_PLATE, SERIF } from '@/pages/landing/media';

const FEATURE_CARDS = [
  { icon: Timer, title: 'Timed & practice modes', copy: 'Run a full timed paper, or slow down and check each answer as you go.' },
  { icon: MessageSquareText, title: 'An anatomy tutor on call', copy: 'Ask why a structure sits where it does, what supplies it, and what happens clinically when it is injured.' },
  { icon: BookOpenCheck, title: 'Lecture notes in one place', copy: 'Course notes filed by region beside the specimens they describe.' },
];

export default function FeaturesSection({ reduced }) {
  return (
    <section id="features" className="mx-auto w-full max-w-[1240px] px-5 pb-24 sm:px-8">
      <div className="grid gap-4 md:grid-cols-6">
        <Reveal reduced={reduced} className="relative overflow-hidden rounded-3xl md:col-span-4 md:row-span-2">
          <div className="relative h-full min-h-[360px]" style={{ background: '#14201d', color: '#f7f4ee' }}>
            <img src={BENTO_PLATE} alt="Cadaveric dissection of the coronary arteries" className="absolute inset-0 h-full w-full object-cover opacity-70" loading="lazy" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#14201d] via-[#14201d]/60 to-transparent" />
            <div className="relative flex h-full flex-col justify-end p-8 sm:p-10">
              <ScanSearch className="h-6 w-6 text-teal-300" strokeWidth={1.5} />
              <h3 className="mt-4 max-w-[18ch] text-[30px] leading-[1.08] tracking-[-0.02em]" style={SERIF}>
                Zoom into tissue the way you would in the lab.
              </h3>
              <p className="mt-3 max-w-[48ch] text-[14.5px] leading-relaxed" style={{ color: 'rgba(247,244,238,0.75)' }}>
                Pinch, pan and zoom to 600% on unlabelled photographs, then open the numbered key to check every structure.
              </p>
            </div>
          </div>
        </Reveal>

        <Reveal reduced={reduced} delay={0.1} className="rounded-3xl border border-black/[0.08] bg-white shadow-[0_1px_0_rgba(20,32,29,0.04),0_12px_32px_-18px_rgba(20,32,29,0.18)] p-7 md:col-span-2">
          <div className="h-full" >
            <ClipboardCheck className="h-6 w-6 text-teal-700" strokeWidth={1.5} />
            <h3 className="mt-4 text-[19px] font-medium tracking-tight">Examiner-style marking</h3>
            <div className="mt-5 space-y-2 font-mono text-[11.5px]">
              {[
                ['Median nerve', 'Correct', '#0f766e'],
                ['Brachial a.', 'Accepted', '#0f766e'],
                ['Ulnar artry', 'Spelling · ½', '#b45309'],
                ['Radial nerve', 'Incorrect', '#c2410c'],
              ].map(([answer, verdict, colour]) => (
                <div key={answer} className="flex items-center justify-between rounded-lg px-3 py-2" style={{ background: 'rgba(20,32,29,0.05)' }}>
                  <span style={{ color: 'rgba(20,32,29,0.85)' }}>{answer}</span>
                  <span style={{ color: colour }}>{verdict}</span>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        <Reveal reduced={reduced} delay={0.15} className="rounded-3xl border border-black/[0.08] bg-white shadow-[0_1px_0_rgba(20,32,29,0.04),0_12px_32px_-18px_rgba(20,32,29,0.18)] p-7 md:col-span-2">
          <BarChart3 className="h-6 w-6 text-teal-700" strokeWidth={1.5} />
          <h3 className="mt-4 text-[19px] font-medium tracking-tight">Know your weak regions</h3>
          <div className="mt-5 space-y-2.5">
            {[['Upper limb', 82], ['Thorax', 64], ['Neuro', 41]].map(([label, value]) => (
              <div key={label}>
                <div className="flex justify-between font-mono text-[10px] uppercase tracking-[0.16em]" style={{ color: 'rgba(20,32,29,0.55)' }}>
                  <span>{label}</span><span>{value}%</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full" style={{ background: 'rgba(20,32,29,0.08)' }}>
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: value < 50 ? '#c2410c' : '#0f766e' }}
                    initial={reduced ? false : { width: 0 }}
                    whileInView={{ width: `${value}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.18em]" style={{ color: 'rgba(20,32,29,0.35)' }}>Example progress view</p>
        </Reveal>

        {FEATURE_CARDS.map((item, index) => {
          const Icon = item.icon;
          return (
            <Reveal key={item.title} reduced={reduced} delay={0.1 + index * 0.08} className="rounded-3xl border border-black/[0.08] bg-white shadow-[0_1px_0_rgba(20,32,29,0.04),0_12px_32px_-18px_rgba(20,32,29,0.18)] p-7 md:col-span-2">
              <Icon className="h-6 w-6 text-teal-700" strokeWidth={1.5} />
              <h3 className="mt-4 text-[19px] font-medium tracking-tight">{item.title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed" style={{ color: 'rgba(20,32,29,0.6)' }}>{item.copy}</p>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
