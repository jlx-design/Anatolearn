/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Pick `count` stations, spreading them across as many specimens as possible. */
export function buildCircuit(keys, count) {
  const byImage = new Map();
  shuffle(keys).forEach((key) => {
    if (!byImage.has(key.image_id)) byImage.set(key.image_id, []);
    byImage.get(key.image_id).push(key);
  });
  const queues = shuffle([...byImage.values()]);
  const picked = [];
  let round = 0;
  while (picked.length < count && queues.some((q) => q.length > round)) {
    queues.forEach((q) => {
      if (picked.length < count && q[round]) picked.push(q[round]);
    });
    round += 1;
  }
  return shuffle(picked);
}

export const COUNTS = [10, 20, 30];
export const TIMES = [30, 60, 90];
