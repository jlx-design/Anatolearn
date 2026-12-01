// Deterministic, rule-based anatomical answer marking.
// Marks come from the administrator's approved answer key and accepted synonyms,
// never from a vague AI similarity score.

const FILLERS = new Set([
  'the', 'a', 'an', 'of', 'and', 'is', 'are', 'was', 'were', 'in', 'on', 'at', 'to',
  'for', 'with', 'that', 'this', 'structure', 'indicated', 'identified', 'pointed',
  'name', 'identify', 'it', 'its', 'itself',
]);

// Category words that every structure of a kind shares; they cannot earn partial credit.
const GENERIC = new Set([
  'nerve', 'nerves', 'muscle', 'muscles', 'artery', 'arteries', 'vein', 'veins', 'bone',
  'bones', 'joint', 'joints', 'ligament', 'ligaments', 'tendon', 'tendons', 'branch',
  'branches', 'part', 'parts', 'region', 'area', 'section', 'group', 'tract', 'fibres',
  'fibers', 'left', 'right',
]);

export function normalizeAnswer(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token && !FILLERS.has(token))
    .join(' ')
    .trim();
}

function tokenList(value) {
  return value ? value.split(' ') : [];
}

// Anatomical categories that can never substitute for one another. A learner who
// writes "femoral artery" for "femoral nerve" is wrong, not half right.
const CATEGORY_GROUPS = [
  ['nerve', 'ganglion', 'plexus', 'root', 'ramus'],
  ['artery', 'arteriole'],
  ['vein', 'vena', 'sinus'],
  ['muscle'],
  ['bone', 'vertebra', 'rib', 'phalanx', 'sternum'],
  ['ligament'],
  ['tendon', 'aponeurosis'],
  ['joint', 'articulation', 'condyle'],
  ['cartilage'],
  ['organ', 'kidney', 'liver', 'lung', 'stomach', 'spleen', 'heart', 'pancreas', 'bladder', 'uterus', 'ovary', 'testis', 'thyroid'],
  ['foramen', 'fossa', 'canal', 'notch', 'groove', 'sulcus', 'meatus', 'hiatus', 'triangle', 'space'],
];

function categoryIndexes(tokens) {
  const found = new Set();
  for (const token of tokens) {
    CATEGORY_GROUPS.forEach((group, index) => {
      if (group.some((word) => word === token || stem(word) === stem(token))) found.add(index);
    });
  }
  return found;
}

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j += 1) prev[j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const above = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return prev[b.length];
}

function similarity(a, b) {
  const longest = Math.max(a.length, b.length);
  if (!longest) return 1;
  return 1 - levenshtein(a, b) / longest;
}

const stem = (token) => token.replace(/(ies)$/, 'y').replace(/(es|s|ed|ing)$/, '');

function tokenMatches(a, b) {
  if (a === b) return true;
  if (stem(a) === stem(b)) return true;
  if (a.length >= 5 && b.length >= 5 && similarity(a, b) >= 0.8) return true;
  if (a.length >= 6 && b.length >= 6 && a.slice(0, 5) === b.slice(0, 5)) return true;
  return false;
}

// Every term in the key is present in the learner's answer.
function coversKey(key, answer) {
  const keyTokens = tokenList(key);
  const answerTokens = tokenList(answer);
  if (!keyTokens.length) return false;
  return keyTokens.every((keyToken) => answerTokens.some((token) => tokenMatches(keyToken, token)));
}

// Share of the key's terms the learner supplied.
function keyCoverage(key, answer) {
  const keyTokens = tokenList(key);
  const answerTokens = tokenList(answer);
  if (!keyTokens.length) return 0;
  const hits = keyTokens.filter((keyToken) => answerTokens.some((token) => tokenMatches(keyToken, token))).length;
  return hits / keyTokens.length;
}

export function gradeAnswer(rawAnswer, correctAnswer, acceptedAnswers, maxMarks) {
  const max = Number(maxMarks) > 0 ? Number(maxMarks) : 1;
  const answer = normalizeAnswer(rawAnswer);
  if (!answer) {
    return { verdict: 'incorrect', marks: 0, max_marks: max, matched: null };
  }

  const candidates = [correctAnswer, ...(acceptedAnswers || [])]
    .map((candidate) => normalizeAnswer(candidate))
    .filter(Boolean);

  const answerSorted = tokenList(answer).slice().sort().join(' ');
  for (const candidate of candidates) {
    if (answer === candidate) return { verdict: 'correct', marks: max, max_marks: max, matched: candidate };
    if (tokenList(candidate).slice().sort().join(' ') === answerSorted) {
      return { verdict: 'correct', marks: max, max_marks: max, matched: candidate };
    }
  }

  // A different anatomical category is never accepted, however closely the wording
  // matches: "femoral artery" is not a mis-spelling of "femoral nerve".
  const answerCategories = categoryIndexes(tokenList(answer));
  if (answerCategories.size) {
    const keyCategories = new Set();
    for (const candidate of candidates) {
      categoryIndexes(tokenList(candidate)).forEach((index) => keyCategories.add(index));
    }
    if (keyCategories.size && ![...answerCategories].some((index) => keyCategories.has(index))) {
      return { verdict: 'incorrect', marks: 0, max_marks: max, matched: null, reason: 'category_conflict' };
    }
  }

  // Spelling tolerance across the whole answer and within individual terms.
  for (const candidate of candidates) {
    if (answer.length >= 5 && similarity(answer, candidate) >= 0.88) {
      return { verdict: 'correct', marks: max, max_marks: max, matched: candidate };
    }
    if (coversKey(candidate, answer)) {
      return { verdict: 'correct', marks: max, max_marks: max, matched: candidate };
    }
  }

  // Partial credit requires a distinguishing term from the key — never just a shared
  // category word such as "nerve" or "muscle" (which would score "median nerve" for
  // "radial nerve").
  const answerTokens = tokenList(answer);
  let bestCoverage = 0;
  let coveredDistinguishing = 0;

  for (const candidate of candidates) {
    const coverage = keyCoverage(candidate, answer);
    const distinguishing = tokenList(candidate).filter((token) => !GENERIC.has(token));
    const covered = distinguishing.filter((keyToken) => answerTokens.some((token) => tokenMatches(keyToken, token))).length;
    if (coverage > bestCoverage || (coverage === bestCoverage && covered > coveredDistinguishing)) {
      bestCoverage = coverage;
      coveredDistinguishing = covered;
    }
  }

  const singleDistinguishing =
    answerTokens.length === 1 && answerTokens[0].length >= 5 && !GENERIC.has(answerTokens[0]);

  if ((bestCoverage >= 0.5 && coveredDistinguishing >= 1) || (singleDistinguishing && coveredDistinguishing >= 1)) {
    const half = Math.round((max / 2) * 100) / 100;
    return { verdict: 'partial', marks: max > 1 ? Math.max(1, half) : half, max_marks: max, matched: null };
  }

  return { verdict: 'incorrect', marks: 0, max_marks: max, matched: null };
}
