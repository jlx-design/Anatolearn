/* Marking happens on the server (checkStation / submitStationAttempt): the browser never sees the key. */
export const toVerdict = (serverVerdict, answer) => {
  if (!String(answer || '').trim()) return 'blank';
  if (serverVerdict === 'correct') return 'correct';
  if (serverVerdict === 'partial') return 'spelling';
  return 'wrong';
};

export const VERDICT_STYLE = {
  correct: 'text-emerald-600 dark:text-emerald-400',
  spelling: 'text-amber-600 dark:text-amber-400',
  wrong: 'text-destructive',
  blank: 'text-muted-foreground',
};

export const VERDICT_LABEL = { correct: 'Correct', spelling: 'Spelling — half mark', wrong: 'Incorrect', blank: 'Not answered' };
