import { base44 } from '@/api/base44Client';

// Crops a square window around a normalised point, taken from the ORIGINAL image
// at its native resolution — so pins stay anatomically correct regardless of how
// the image was displayed (resized, zoomed, panned or on a different screen).

const loadImage = (src) => new Promise((resolve, reject) => {
  const image = new window.Image();
  image.crossOrigin = 'anonymous';
  image.decoding = 'async';
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error('image-load'));
  image.src = src;
});

export async function cropAroundPoint(src, x, y, { scale = 0.22, size = 720 } = {}) {
  const image = await loadImage(src);
  const naturalWidth = image.naturalWidth || image.width;
  const naturalHeight = image.naturalHeight || image.height;
  if (!naturalWidth || !naturalHeight) throw new Error('image-size');

  const side = Math.max(160, Math.min(naturalWidth, naturalHeight) * scale);
  const centreX = Math.min(Math.max(x, 0), 1) * naturalWidth;
  const centreY = Math.min(Math.max(y, 0), 1) * naturalHeight;
  const sx = Math.min(Math.max(centreX - side / 2, 0), Math.max(naturalWidth - side, 0));
  const sy = Math.min(Math.max(centreY - side / 2, 0), Math.max(naturalHeight - side, 0));

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('canvas-unavailable');
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, sx, sy, side, side, 0, 0, size, size);

  const blob = await new Promise((resolve) => canvas.toBlob((value) => resolve(value), 'image/jpeg', 0.92));
  if (!blob) throw new Error('canvas-export');

  return {
    blob,
    focusX: (centreX - sx) / side,
    focusY: (centreY - sy) / side,
  };
}

export async function uploadCrop(crop) {
  const file = new File([crop.blob], `pin-crop-${Date.now()}.jpg`, { type: 'image/jpeg' });
  const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
  return file_url;
}
