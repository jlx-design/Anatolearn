import { gradeAnswer } from './marking.ts';

// One marking path for every keyed station: practice checks, steeplechase papers and any
// paper type added later. The rules themselves live in marking.ts — this module only
// prepares the key, so the station bank can stay plain legend text and still mark well.

const ABBREVIATIONS: [RegExp, string][] = [
  [/\bmm\.?\s/g, 'muscles '],
  [/\bm\.?\s/g, 'muscle '],
  [/\baa\.?\s/g, 'arteries '],
  [/\ba\.?\s/g, 'artery '],
  [/\bnn\.?\s/g, 'nerves '],
  [/\bn\.?\s/g, 'nerve '],
  [/\bvv\.?\s/g, 'veins '],
  [/\bv\.?\s/g, 'vein '],
  [/\blig\.?\s/g, 'ligament '],
  [/\bbr\.?\s/g, 'branch '],
  [/\brt\.?\s/g, 'right '],
  [/\blt\.?\s/g, 'left '],
  [/\bant\.?\s/g, 'anterior '],
  [/\bpost\.?\s/g, 'posterior '],
  [/\bsup\.?\s/g, 'superior '],
  [/\binf\.?\s/g, 'inferior '],
  [/\bmed\.?\s/g, 'medial '],
  [/\blat\.?\s/g, 'lateral '],
  [/\bfibularis\b/g, 'peroneus'],
  [/\bfibular\b/g, 'peroneal'],
  [/\b1st\b/g, 'first'],
  [/\b2nd\b/g, 'second'],
];

export function expand(text: unknown) {
  let value = ` ${String(text ?? '').toLowerCase()} `;
  for (const [pattern, replacement] of ABBREVIATIONS) value = value.replace(pattern, replacement);
  return value.trim();
}

// The legend name without its qualifying notes:
// "Head of femur (fovea capitis)" → "Head of femur", "Kidney, anterior surface" → "Kidney".
export function derivedAnswer(structure: unknown) {
  return String(structure ?? '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .split(/[;,]|\s[–—]\s|\s-\s/)[0]
    .replace(/\s+/g, ' ')
    .trim();
}

// Marks one student answer against a StationKey record. Always returns the structure the
// student should have written, so the client never needs the key itself.
// Legends often end with the structure's kind ("Biceps brachii muscle", "Thoracoacromial
// artery"). An examiner accepts the name without it, so that shorter form is accepted too.
const CATEGORY_WORDS = new Set([
  'muscle', 'muscles', 'nerve', 'nerves', 'artery', 'arteries', 'vein', 'veins',
  'ligament', 'ligaments', 'tendon', 'tendons', 'bone', 'bones', 'joint', 'joints', 'cartilage',
]);

function withoutCategoryWord(text: string) {
  const tokens = text.split(/\s+/).filter(Boolean);
  const kept = tokens.filter((token) => !CATEGORY_WORDS.has(token));
  return kept.length && kept.length < tokens.length ? kept.join(' ') : '';
}

export function markStation(rawAnswer: unknown, key: any) {
  const primary = String(key?.answer ?? '').trim() || derivedAnswer(key?.structure);
  const accepted = [
    ...(Array.isArray(key?.accepted_answers) ? key.accepted_answers : []).map((value: unknown) => expand(value)),
    withoutCategoryWord(expand(primary)),
  ].filter(Boolean);
  const graded = gradeAnswer(expand(rawAnswer), expand(primary), accepted, 1);
  return { verdict: graded.verdict, score: graded.marks, structure: key?.structure || primary, answer: primary };
}
