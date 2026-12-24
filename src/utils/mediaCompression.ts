import type { BookAttachment } from '../types/organizerBook';

export interface CompressedImageResult {
  dataUrl: string;
  sizeKb: number;
  originalSizeKb: number;
  width: number;
  height: number;
}

/**
 * Compresses an uploaded image file via offscreen canvas so journal memories
 * and booking photos stay compact (~40-110 KB) for both localStorage and Firestore sync.
 */
export async function compressImageFile(
  file: File,
  options?: { maxDimension?: number; quality?: number },
): Promise<CompressedImageResult> {
  const maxDimension = options?.maxDimension ?? 960;
  const initialQuality = options?.quality ?? 0.72;
  const originalSizeKb = Math.max(1, Math.round(file.size / 1024));

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas context unavailable for image compression.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    let quality = initialQuality;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);

    // Step quality down slightly if still above ~135 KB base64 length
    while (dataUrl.length > 180_000 && quality > 0.42) {
      quality = Number((quality - 0.1).toFixed(2));
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    const approxBytes = Math.round((dataUrl.length * 3) / 4);
    return {
      dataUrl,
      sizeKb: Math.max(1, Math.round(approxBytes / 1024)),
      originalSizeKb,
      width: targetW,
      height: targetH,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Reads a booking confirmation image (compressed) or compact PDF voucher (<= 240 KB)
 * into a portable BookAttachment object.
 */
export async function readBookingAttachmentFile(file: File): Promise<BookAttachment> {
  if (file.type.startsWith('image/')) {
    const compressed = await compressImageFile(file, { maxDimension: 1080, quality: 0.74 });
    return {
      name: file.name,
      mimeType: 'image/jpeg',
      dataUrl: compressed.dataUrl,
      sizeKb: compressed.sizeKb,
    };
  }

  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    const maxPdfBytes = 240 * 1024;
    if (file.size > maxPdfBytes) {
      throw new Error(
        `PDF is ${Math.round(file.size / 1024)} KB. Please upload a PDF under 240 KB or upload a screenshot image (auto-compressed).`,
      );
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('Failed to read PDF file.'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read PDF file.'));
      reader.readAsDataURL(file);
    });
    return {
      name: file.name,
      mimeType: 'application/pdf',
      dataUrl,
      sizeKb: Math.max(1, Math.round(file.size / 1024)),
    };
  }

  throw new Error('Unsupported file type. Please attach a JPG/PNG image or compact PDF.');
}
