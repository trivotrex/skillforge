import jsQR from 'jsqr';

export interface DetectedPosterQr {
  url: string;
  /** Normalized percentages (0–100) relative to the rendered poster image dimensions. */
  box: {
    leftPct: number;
    topPct: number;
    widthPct: number;
    heightPct: number;
  };
}

/**
 * Validates and normalizes an external HTTP(S) URL.
 * Rejects javascript:, data:, file:, or malformed URLs.
 */
export function sanitizeExternalUrl(raw?: string | null): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const candidate =
    /^https?:\/\//i.test(trimmed)
      ? trimmed
      : /^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/.*)?$/i.test(trimmed)
        ? `https://${trimmed}`
        : null;

  if (!candidate) return null;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

const qrDetectionCache = new Map<string, Promise<DetectedPosterQr | null>>();

function runScanRegion(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement,
  imgW: number,
  imgH: number,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  targetMaxDim: number
): DetectedPosterQr | null {
  const scale = Math.min(1, targetMaxDim / Math.max(sw, sh));
  const dw = Math.max(1, Math.round(sw * scale));
  const dh = Math.max(1, Math.round(sh * scale));

  ctx.canvas.width = dw;
  ctx.canvas.height = dh;
  ctx.clearRect(0, 0, dw, dh);
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, dw, dh);

  let imageData: ImageData;
  try {
    imageData = ctx.getImageData(0, 0, dw, dh);
  } catch {
    return null;
  }

  const decoded = jsQR(imageData.data, dw, dh, { inversionAttempts: 'attemptBoth' });
  if (!decoded || !decoded.data) return null;

  const safeUrl = sanitizeExternalUrl(decoded.data);
  if (!safeUrl) return null;

  const pts = [
    decoded.location.topLeftCorner,
    decoded.location.topRightCorner,
    decoded.location.bottomRightCorner,
    decoded.location.bottomLeftCorner,
  ];
  const minX = Math.min(...pts.map((p) => p.x));
  const maxX = Math.max(...pts.map((p) => p.x));
  const minY = Math.min(...pts.map((p) => p.y));
  const maxY = Math.max(...pts.map((p) => p.y));

  // Map back from region canvas coordinates to full image percentages
  const origLeft = sx + minX / scale;
  const origTop = sy + minY / scale;
  const origWidth = (maxX - minX) / scale;
  const origHeight = (maxY - minY) / scale;

  const leftPct = Math.max(0, Math.min(96, (origLeft / imgW) * 100));
  const topPct = Math.max(0, Math.min(96, (origTop / imgH) * 100));
  const widthPct = Math.max(4, Math.min(100 - leftPct, (origWidth / imgW) * 100));
  const heightPct = Math.max(4, Math.min(100 - topPct, (origHeight / imgH) * 100));

  return {
    url: safeUrl,
    box: { leftPct, topPct, widthPct, heightPct },
  };
}

/**
 * Detects a scannable QR code inside a poster image in-browser and returns its
 * validated URL + exact normalized bounding box so the QR can be rendered as a
 * clickable hotspot overlay. Memoized per image URL.
 */
export function detectPosterQr(src?: string | null): Promise<DetectedPosterQr | null> {
  if (typeof window === 'undefined' || typeof src !== 'string' || !src.trim()) {
    return Promise.resolve(null);
  }

  const key = src.trim();
  const cached = qrDetectionCache.get(key);
  if (cached) return cached;

  const promise = new Promise<DetectedPosterQr | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      const imgW = img.naturalWidth || img.width;
      const imgH = img.naturalHeight || img.height;
      if (!imgW || !imgH) {
        resolve(null);
        return;
      }

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        resolve(null);
        return;
      }

      // Pass 1: Full poster scan at crisp resolution
      const fullHit = runScanRegion(ctx, img, imgW, imgH, 0, 0, imgW, imgH, 1200);
      if (fullHit) {
        resolve(fullHit);
        return;
      }

      // Pass 2: Corner & bottom-strip crops (many Indonesian event posters place small QR codes in bottom corners)
      const regions: Array<[number, number, number, number]> = [
        [imgW * 0.45, imgH * 0.45, imgW * 0.55, imgH * 0.55], // bottom-right
        [0, imgH * 0.45, imgW * 0.55, imgH * 0.55], // bottom-left
        [imgW * 0.45, 0, imgW * 0.55, imgH * 0.55], // top-right
        [0, 0, imgW * 0.55, imgH * 0.55], // top-left
        [0, imgH * 0.65, imgW, imgH * 0.35], // bottom strip
      ];

      for (const [sx, sy, sw, sh] of regions) {
        const hit = runScanRegion(ctx, img, imgW, imgH, sx, sy, sw, sh, 900);
        if (hit) {
          resolve(hit);
          return;
        }
      }

      resolve(null);
    };

    img.onerror = () => resolve(null);
    img.src = key;
  });

  qrDetectionCache.set(key, promise);
  return promise;
}
