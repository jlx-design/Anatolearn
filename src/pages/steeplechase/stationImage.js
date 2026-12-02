import { useEffect, useState } from 'react';

/** Try each URL in order and return the first one that actually loads. */
export function useBestSrc(candidates) {
  const list = candidates.filter(Boolean);
  const keyStr = list.join('|');
  const [state, setState] = useState({ src: list[list.length - 1] || '', ratio: 0 });
  useEffect(() => {
    let cancelled = false;
    const tryAt = (i) => {
      if (i >= list.length) return;
      const img = new window.Image();
      img.onload = () => !cancelled && setState({ src: list[i], ratio: img.naturalWidth / (img.naturalHeight || 1) });
      img.onerror = () => !cancelled && tryAt(i + 1);
      img.src = list[i];
    };
    tryAt(0);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyStr]);
  return state;
}

/** Keeps a whole picture visible within ~60% of the screen height. */
export function fitStyle(ratio) {
  return ratio ? { maxWidth: `min(100%, calc(60vh * ${ratio.toFixed(3)}))` } : undefined;
}

/** High-resolution Stanford copies of the numbered key (.D) and photograph (.L). */
export function hiResCandidates(image) {
  const key = image?.labelled_file_url || '';
  const isBassett = /lane\.stanford\.edu\/.+\.D\.jpg$/i.test(key);
  const largeKey = isBassett ? key.replace('/medium/', '/large/') : '';
  const largePhoto = isBassett ? largeKey.replace(/\.D\.jpg$/i, '.L.jpg') : '';
  return {
    key: [largeKey, key],
    photo: [largePhoto, image?.file_url],
  };
}
