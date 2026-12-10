const MAX_BYTES = 35 * 1024 * 1024;
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];

export type ImageModerationResult =
  | { ok: true; dataUrl: string }
  | { ok: false; error: string };

function detectMime(bytes: Uint8Array): string | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'image/png';
  }
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not read that image.'));
    image.src = src;
  });
}

/**
 * Pixel heuristic: large contiguous flesh-tone coverage plus high-saturation
 * explicit regions. Conservative thresholds avoid blocking ordinary portraits.
 */
function scanPixels(image: HTMLImageElement): boolean {
  const size = 224;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return false;

  const scale = Math.max(size / image.width, size / image.height);
  const drawW = image.width * scale;
  const drawH = image.height * scale;
  context.drawImage(image, (size - drawW) / 2, (size - drawH) / 2, drawW, drawH);

  let skin = 0;
  let centerSkin = 0;
  let centerTotal = 0;
  let saturated = 0;
  const { data } = context.getImageData(0, 0, size, size);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const index = (y * size + x) * 4;
      const r = data[index];
      const g = data[index + 1];
      const b = data[index + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const isSkin =
        r > 60 &&
        g > 30 &&
        b > 15 &&
        r >= g &&
        g >= b &&
        r - g > 6 &&
        g - b > 2 &&
        max - min > 10;

      if (isSkin) skin += 1;
      if (x > 56 && x < 168 && y > 56 && y < 168) {
        centerTotal += 1;
        if (isSkin) centerSkin += 1;
      }

      const saturation = max === 0 ? 0 : (max - min) / max;
      if (saturation > 0.62 && r > 120 && r > g * 1.25 && r > b * 1.1) saturated += 1;
    }
  }

  const skinRatio = skin / (size * size);
  const centerRatio = centerSkin / Math.max(1, centerTotal);
  const explicitRatio = saturated / (size * size);

  return (
    (skinRatio > 0.72 && centerRatio > 0.82) ||
    skinRatio > 0.82 ||
    (explicitRatio > 0.38 && skinRatio > 0.5)
  );
}

export async function validateAndModerateImage(file: File): Promise<ImageModerationResult> {
  if (!file) {
    return { ok: false, error: 'Choose a PNG, JPG, or WebP image.' };
  }

  if (file.size > MAX_BYTES) {
    return { ok: false, error: 'Image must be 35MB or smaller before auto-compression.' };
  }

  if (/svg/i.test(file.type) || /\.svg$/i.test(file.name)) {
    return { ok: false, error: 'SVG uploads are not allowed.' };
  }

  if (file.type && !ALLOWED_MIME.includes(file.type)) {
    return { ok: false, error: 'Use a PNG, JPG, or WebP image.' };
  }

  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const detected = detectMime(header);
  if (!detected) {
    return { ok: false, error: 'That file is not a valid PNG, JPG, or WebP image.' };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(objectUrl);
    if (image.width < 32 || image.height < 32) {
      return { ok: false, error: 'Image is too small. Choose a larger photo.' };
    }

    if (scanPixels(image)) {
      return {
        ok: false,
        error:
          'Upload blocked: Image triggered our campus safety filter. Please choose an appropriate profile or banner photo.',
      };
    }

    const maxDim = 1400;
    const scale = Math.min(1, maxDim / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d');
    if (!context) {
      return { ok: false, error: 'Could not process that image.' };
    }
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    return {
      ok: true,
      dataUrl: canvas.toDataURL(detected === 'image/png' ? 'image/png' : 'image/jpeg', 0.86),
    };
  } catch {
    return { ok: false, error: 'Could not read that image.' };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
