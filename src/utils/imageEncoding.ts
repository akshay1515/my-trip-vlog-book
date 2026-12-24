/**
 * Downscales a client File or image URL to a compact JPEG base64 payload
 * safe to send to `/api/companion/caption-photo` without server-side SSRF.
 */
function renderImageElementToJpegBase64(
  img: HTMLImageElement,
  maxDim = 768,
): { imageBase64: string; mimeType: 'image/jpeg' } {
  const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const width = Math.max(1, Math.round((img.naturalWidth || 1) * ratio));
  const height = Math.max(1, Math.round((img.naturalHeight || 1) * ratio));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing canvas is unavailable.');
  }
  ctx.drawImage(img, 0, 0, width, height);

  let quality = 0.78;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length > 480_000 && quality > 0.35) {
    quality -= 0.12;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  const base64 = dataUrl.split(',')[1] || '';
  if (!base64) {
    throw new Error('Could not encode photo preview.');
  }
  return { imageBase64: base64, mimeType: 'image/jpeg' };
}

function loadImageFromSrc(src: string, withCors: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (withCors) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to decode image for AI captioning.'));
    img.src = src;
  });
}

export async function encodePhotoSourceToJpegBase64(
  source: File | string,
): Promise<{ imageBase64: string; mimeType: 'image/jpeg' }> {
  if (typeof source !== 'string') {
    const objectUrl = URL.createObjectURL(source);
    try {
      const img = await loadImageFromSrc(objectUrl, false);
      return renderImageElementToJpegBase64(img);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  if (source.startsWith('data:image/')) {
    const img = await loadImageFromSrc(source, false);
    return renderImageElementToJpegBase64(img);
  }

  // Same-origin or CORS-enabled Firebase Storage URL
  try {
    const img = await loadImageFromSrc(source, true);
    return renderImageElementToJpegBase64(img);
  } catch {
    const response = await fetch(source);
    if (!response.ok) {
      throw new Error('Unable to load image bytes for AI captioning.');
    }
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    try {
      const img = await loadImageFromSrc(blobUrl, false);
      return renderImageElementToJpegBase64(img);
    } finally {
      URL.revokeObjectURL(blobUrl);
    }
  }
}
