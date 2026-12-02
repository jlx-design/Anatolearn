import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

const PALETTE = {
  roots: '#5eead4',
  trunks: '#67e8f9',
  divisions: '#a5b4fc',
  cords: '#fcd34d',
  branches: '#f9a8d4',
};

const GROUPS = [
  { id: 'roots', label: 'Roots', caption: 'C5–T1' },
  { id: 'trunks', label: 'Trunks', caption: 'Upper · Middle · Lower' },
  { id: 'divisions', label: 'Divisions', caption: 'Anterior · Posterior' },
  { id: 'cords', label: 'Cords', caption: 'Lateral · Posterior · Medial' },
  { id: 'branches', label: 'Terminal branches', caption: 'Five named nerves' },
];

const NODES = [
  {
    id: 'c5', label: 'C5 root', group: 'roots', width: 3.4,
    paths: ['M60 108 C170 116 262 140 320 168'],
    note: 'Ventral ramus of C5. Joins C6 to form the upper trunk and contributes a branch to the phrenic nerve.',
  },
  {
    id: 'c6', label: 'C6 root', group: 'roots', width: 3.4,
    paths: ['M60 196 C170 190 262 178 320 168'],
    note: 'Ventral ramus of C6. Together with C5 it forms the upper trunk.',
  },
  {
    id: 'c7', label: 'C7 root', group: 'roots', width: 3.4,
    paths: ['M60 276 C170 274 280 272 370 272'],
    note: 'Ventral ramus of C7. Continues alone as the middle trunk.',
  },
  {
    id: 'c8', label: 'C8 root', group: 'roots', width: 3.4,
    paths: ['M60 372 C170 386 262 404 320 412'],
    note: 'Ventral ramus of C8. Joins T1 to form the lower trunk.',
  },
  {
    id: 't1', label: 'T1 root', group: 'roots', width: 3.4,
    paths: ['M60 446 C170 442 262 428 320 412'],
    note: 'Ventral ramus of T1, crossing the first rib to join C8 in the lower trunk.',
  },
  {
    id: 'upper-trunk', label: 'Upper trunk', group: 'trunks', width: 4.6,
    paths: ['M320 168 L455 182'],
    note: 'Formed by C5 and C6 at the lateral border of scalenus anterior. Gives the suprascapular nerve and the nerve to subclavius.',
  },
  {
    id: 'middle-trunk', label: 'Middle trunk', group: 'trunks', width: 4.6,
    paths: ['M370 272 L455 272'],
    note: 'A direct continuation of the C7 root.',
  },
  {
    id: 'lower-trunk', label: 'Lower trunk', group: 'trunks', width: 4.6,
    paths: ['M320 412 L455 352'],
    note: 'Formed by C8 and T1 behind the subclavian artery, resting on the first rib.',
  },
  {
    id: 'div-upper-anterior', label: 'Anterior division · upper trunk', group: 'divisions', width: 2.8,
    paths: ['M455 182 L515 222'],
    note: 'Anterior divisions of the upper and middle trunks unite to form the lateral cord.',
  },
  {
    id: 'div-upper-posterior', label: 'Posterior division · upper trunk', group: 'divisions', width: 2.8,
    paths: ['M455 182 L515 258'],
    note: 'Posterior divisions of all three trunks unite to form the posterior cord.',
  },
  {
    id: 'div-middle-anterior', label: 'Anterior division · middle trunk', group: 'divisions', width: 2.8,
    paths: ['M455 272 L515 238'],
    note: 'Joins the anterior division of the upper trunk for the lateral cord.',
  },
  {
    id: 'div-middle-posterior', label: 'Posterior division · middle trunk', group: 'divisions', width: 2.8,
    paths: ['M455 272 L515 282'],
    note: 'Contributes to the posterior cord.',
  },
  {
    id: 'div-lower-anterior', label: 'Anterior division · lower trunk', group: 'divisions', width: 2.8,
    paths: ['M455 352 L515 306'],
    note: 'Continues alone as the medial cord.',
  },
  {
    id: 'div-lower-posterior', label: 'Posterior division · lower trunk', group: 'divisions', width: 2.8,
    paths: ['M455 352 L515 296'],
    note: 'Contributes to the posterior cord.',
  },
  {
    id: 'lateral-cord', label: 'Lateral cord', group: 'cords', width: 6,
    paths: ['M515 222 L545 230 L700 214'],
    note: 'Lateral to the second part of the axillary artery. Gives the musculocutaneous nerve and the lateral root of the median nerve.',
  },
  {
    id: 'posterior-cord', label: 'Posterior cord', group: 'cords', width: 6,
    paths: ['M515 258 C528 264 534 268 545 272 L700 266'],
    note: 'Behind the axillary artery. Gives the axillary and radial nerves, with the subscapular and thoracodorsal branches.',
  },
  {
    id: 'medial-cord', label: 'Medial cord', group: 'cords', width: 6,
    paths: ['M515 306 L560 306 L700 306'],
    note: 'Medial to the axillary artery. Gives the ulnar nerve and the medial root of the median nerve.',
  },
  {
    id: 'musculocutaneous', label: 'Musculocutaneous nerve', group: 'branches', width: 3.6,
    paths: ['M700 214 C760 186 812 146 876 100'],
    label_xy: [880, 100],
    note: 'From the lateral cord. Pierces coracobrachialis, supplies the anterior arm, then continues as the lateral cutaneous nerve of the forearm.',
  },
  {
    id: 'axillary', label: 'Axillary nerve', group: 'branches', width: 3.6,
    paths: ['M700 266 C742 240 792 208 876 182'],
    label_xy: [880, 182],
    note: 'From the posterior cord. Runs through the quadrangular space with the posterior circumflex humeral artery to deltoid and teres minor — injured in shoulder dislocation.',
  },
  {
    id: 'radial', label: 'Radial nerve', group: 'branches', width: 3.6,
    paths: ['M700 266 C752 302 806 420 876 468'],
    label_xy: [880, 468],
    note: 'The largest branch of the posterior cord. Spiral groove of the humerus; supplies the posterior compartments. Injury gives wrist drop.',
  },
  {
    id: 'median', label: 'Median nerve', group: 'branches', width: 3.6,
    paths: ['M700 214 C730 222 748 234 762 246', 'M700 306 C726 300 744 268 762 246', 'M762 246 C800 282 832 302 876 318'],
    label_xy: [880, 318],
    note: 'Formed by the lateral and medial roots that embrace the axillary artery. No branches in the arm; supplies most forearm flexors and the thenar muscles — carpal tunnel syndrome.',
  },
  {
    id: 'ulnar', label: 'Ulnar nerve', group: 'branches', width: 3.6,
    paths: ['M700 306 C758 340 812 378 876 400'],
    label_xy: [880, 400],
    note: 'From the medial cord. Passes behind the medial epicondyle to supply most intrinsic hand muscles — injury produces a claw hand.',
  },
];

const ROOT_LABELS = [
  { text: 'C5', x: 44, y: 112 },
  { text: 'C6', x: 44, y: 200 },
  { text: 'C7', x: 44, y: 280 },
  { text: 'C8', x: 44, y: 376 },
  { text: 'T1', x: 44, y: 450 },
];

const CAPTIONS = [
  { text: 'Roots', x: 44, y: 30, anchor: 'start' },
  { text: 'Trunks', x: 350, y: 30, anchor: 'middle' },
  { text: 'Divisions', x: 486, y: 30, anchor: 'middle' },
  { text: 'Cords', x: 612, y: 30, anchor: 'middle' },
  { text: 'Branches', x: 792, y: 30, anchor: 'middle' },
];

export default function BrachialPlexus({ reducedMotion = false, className }) {
  const [activeId, setActiveId] = useState(null);
  const [stage, setStage] = useState(0);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const timer = window.setInterval(() => setStage((current) => (current + 1) % GROUPS.length), 1700);
    return () => window.clearInterval(timer);
  }, [reducedMotion]);

  const active = NODES.find((node) => node.id === activeId) || null;
  const stagedGroup = GROUPS[stage].id;

  const groupOpacity = (group) => {
    if (activeId) return active?.group === group ? 1 : 0.42;
    if (reducedMotion) return 1;
    return stagedGroup === group ? 1 : 0.58;
  };

  return (
    <div className={cn('w-full', className)}>
      <svg
        viewBox="0 0 960 512"
        role="group"
        aria-label="Schematic of the brachial plexus from C5 to T1 through trunks, divisions and cords to the terminal branches"
        className="block w-full select-none"
      >
        {CAPTIONS.map((caption) => (
          <text
            key={caption.text}
            x={caption.x}
            y={caption.y}
            textAnchor={caption.anchor}
            className="fill-white/35 font-mono"
            style={{ fontSize: 9, letterSpacing: '2.4px' }}
          >
            {caption.text.toUpperCase()}
          </text>
        ))}

        <line x1="40" y1="478" x2="920" y2="478" stroke="hsl(0 0% 100% / 0.07)" strokeWidth="1" />

        {GROUPS.map((group) => (
          <g key={group.id} style={{ opacity: groupOpacity(group.id), transition: 'opacity 420ms ease' }}>
            {NODES.filter((node) => node.group === group.id).map((node) =>
              node.paths.map((d, index) => {
                const isActive = activeId === node.id;
                return (
                  <g key={`${node.id}-${index}`}>
                    <path
                      d={d}
                      fill="none"
                      stroke={PALETTE[group.id]}
                      strokeWidth={isActive ? node.width + 1.6 : node.width}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ transition: 'stroke-width 220ms ease' }}
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke="white"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                      strokeDasharray="4 14"
                      className={reducedMotion ? undefined : 'plexus-flow'}
                      opacity={isActive ? 0.55 : 0.22}
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke="transparent"
                      strokeWidth="20"
                      role="button"
                      tabIndex={0}
                      aria-label={node.label}
                      onPointerEnter={() => setActiveId(node.id)}
                      onPointerLeave={() => setActiveId((current) => (current === node.id ? null : current))}
                      onClick={() => setActiveId(node.id)}
                      onFocus={() => setActiveId(node.id)}
                      onBlur={() => setActiveId((current) => (current === node.id ? null : current))}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setActiveId(node.id);
                        }
                      }}
                      style={{ cursor: 'pointer', outline: 'none' }}
                    />
                  </g>
                );
              }),
            )}
          </g>
        ))}

        {ROOT_LABELS.map((label) => (
          <text
            key={label.text}
            x={label.x}
            y={label.y}
            textAnchor="end"
            className="fill-white/70 font-mono"
            style={{ fontSize: 11, letterSpacing: '0.6px' }}
          >
            {label.text}
          </text>
        ))}

        {active?.label_xy ? (
          <g>
            <circle cx="876" cy={active.label_xy[1]} r="3" fill={PALETTE.branches} />
            <text
              x={active.label_xy[0]}
              y={active.label_xy[1] + 4}
              className="fill-white font-mono"
              style={{ fontSize: 11.5, letterSpacing: '0.4px' }}
            >
              {active.label.replace(' nerve', '')}
            </text>
          </g>
        ) : null}

      </svg>

      <div className="min-h-[62px] border-t border-white/10 px-4 py-2.5">
        {active ? (
          <>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: PALETTE[active.group] }} />
              <p className="text-[12.5px] font-medium text-white">{active.label}</p>
              <span className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-white/45">
                {GROUPS.find((group) => group.id === active.group)?.label}
              </span>
            </div>
            <p className="mt-1 text-[11.5px] leading-relaxed text-white/65">{active.note}</p>
          </>
        ) : (
          <div className="flex h-[46px] items-center">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-white/45">
              Hover or tap a structure to reveal its name
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-white/10 px-4 py-2.5">
        {GROUPS.map((group) => (
          <span key={group.id} className="inline-flex items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-[0.14em] text-white/50">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: PALETTE[group.id] }} />
            {group.label}
          </span>
        ))}
      </div>
    </div>
  );
}
