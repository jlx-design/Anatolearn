import Reveal from '@/pages/landing/Reveal';
import { SERIF } from '@/pages/landing/media';

const STEPS = [
  {
    no: 'I',
    title: 'Rotate through the stations',
    copy: 'A numbered pin on a real dissection. One structure per station, exactly like the steeplechase in your practical exam.',
  },
  {
    no: 'II',
    title: 'Answer before the bell',
    copy: 'Sixty seconds a station by default. When the bell goes you move on — no going back, no second look.',
  },
  {
    no: 'III',
    title: 'Get marked like an examiner',
    copy: 'Accepted synonyms, spelling tolerance and partial credit, then the correct answer, its relations and why it matters clinically.',
  },
];

export default function MethodSection({ reduced }) {
  return (
    <section id="method" className="mx-auto w-full max-w-[1240px] px-5 py-24 sm:px-8">
      <Reveal reduced={reduced} className="max-w-2xl">
        <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-teal-700/80">The method</p>
        <h2 className="mt-3 text-[clamp(2rem,4vw,3.3rem)] leading-[1.04] tracking-[-0.025em]" style={SERIF}>
          Built around how the spotter is actually <em className="text-teal-700">examined.</em>
        </h2>
      </Reveal>
      <div className="mt-14 grid gap-px overflow-hidden rounded-3xl md:grid-cols-3" style={{ background: 'rgba(20,32,29,0.1)' }}>
        {STEPS.map((step, index) => (
          <Reveal key={step.no} reduced={reduced} delay={index * 0.1} className="relative bg-[#f7f4ee] p-8 sm:p-10">
            <span className="text-[64px] leading-none" style={{ ...SERIF, color: 'rgba(15,118,110,0.85)' }}>{step.no}</span>
            <h3 className="mt-8 text-[20px] font-medium tracking-tight">{step.title}</h3>
            <p className="mt-3 text-[14.5px] leading-relaxed" style={{ color: 'rgba(20,32,29,0.6)' }}>{step.copy}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
