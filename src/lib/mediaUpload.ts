import { isSupabaseConfigured, supabase } from '@/lib/supabaseClient';
import { validateAndModerateImage } from '@/lib/imageModeration';

export const MEDIA_BUCKET = 'skillforge-media';
export const MAX_MEDIA_BYTES = 5 * 1024 * 1024; // 5 MB storage limit
export const MAX_RAW_INPUT_BYTES = 35 * 1024 * 1024; // 35 MB raw input cap before auto-compression
const TARGET_COMPRESSED_BYTES = Math.floor(4.5 * 1024 * 1024); // Comfortable headroom under 5 MB

export function formatBytesCompact(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * Returns true for remote HTTP(S) media URLs or root-relative local static
 * paths (such as `/posters/competitions/...`), rejecting protocol-relative URLs.
 */
export function isValidMediaUrl(value?: string | null): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return /^https?:\/\//i.test(trimmed) || /^\/(?!\/)/.test(trimmed);
}

export interface MediaSpec {
  aspect: number;
  aspectLabel: string;
  minWidth: number;
  minHeight: number;
  outputWidth: number;
  outputHeight: number;
  requirementHint: string;
}

export const MEDIA_SPECS: Record<MediaKind, MediaSpec> = {
  avatar: {
    aspect: 1,
    aspectLabel: '1:1',
    minWidth: 200,
    minHeight: 200,
    outputWidth: 512,
    outputHeight: 512,
    requirementHint: '1:1 square · Min 200×200 px · Recommended 512×512 px',
  },
  banner: {
    aspect: 16 / 5,
    aspectLabel: '16:5',
    minWidth: 640,
    minHeight: 200,
    outputWidth: 1280,
    outputHeight: 400,
    requirementHint: '16:5 wide · Min 640×200 px · Recommended 1280×400 px',
  },
  'project-banner': {
    aspect: 16 / 5,
    aspectLabel: '16:5',
    minWidth: 640,
    minHeight: 200,
    outputWidth: 1280,
    outputHeight: 400,
    requirementHint: '16:5 wide · Min 640×200 px · Recommended 1280×400 px',
  },
  'project-poster': {
    aspect: 3 / 4,
    aspectLabel: '3:4 / 4:5 / A4',
    minWidth: 300,
    minHeight: 300,
    outputWidth: 1200,
    outputHeight: 1600,
    requirementHint: 'Portrait 3:4, 4:5, or A4 · Min 300×300 px · Never cropped',
  },
};

export type PreparedPosterResult =
  | {
      ok: true;
      file: File;
      width: number;
      height: number;
      wasCompressed?: boolean;
      originalBytes?: number;
      finalBytes?: number;
    }
  | { ok: false; error: string };

export type PreparedCropResult =
  | {
      ok: true;
      mode: 'gif';
      file: File;
      width: number;
      height: number;
      wasCompressed?: boolean;
      originalBytes?: number;
      finalBytes?: number;
    }
  | {
      ok: true;
      mode: 'crop';
      dataUrl: string;
      width: number;
      height: number;
      wasCompressed?: boolean;
      originalBytes?: number;
      finalBytes?: number;
    }
  | { ok: false; error: string };

/** Decode an uploaded image file in-browser to read its exact pixel dimensions. */
export async function measureImageDimensions(
  file: Blob
): Promise<{ width: number; height: number }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    return await new Promise<{ width: number; height: number }>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        resolve({
          width: img.naturalWidth || img.width,
          height: img.naturalHeight || img.height,
        });
      };
      img.onerror = () => reject(new Error('Could not read image dimensions.'));
      img.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Validates size, format (blocking SVG), minimum pixel dimensions, and campus
 * safety moderation before opening ImageCropper (or uploading animated GIFs).
 */
export async function prepareImageForCrop(
  file: File,
  kind: MediaKind
): Promise<PreparedCropResult> {
  const spec = MEDIA_SPECS[kind];

  if (file.size > MAX_RAW_INPUT_BYTES) {
    return { ok: false, error: 'Image file is too large (max 35 MB before auto-compression).' };
  }

  if (/svg/i.test(file.type) || /\.svg$/i.test(file.name)) {
    return {
      ok: false,
      error: 'SVG uploads are not allowed. Use JPG, PNG, WebP, or GIF.',
    };
  }

  let detectedMime: AllowedMediaMime;
  try {
    detectedMime = await validateMediaBlob(file, file.name, { allowOversizedRaw: true });
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unsupported image file.',
    };
  }

  let workingFile = file;
  let workingMime = detectedMime;
  let wasCompressed = false;
  const originalBytes = file.size;

  if (file.size > MAX_MEDIA_BYTES) {
    const compressed = await compressIfNeeded(file, detectedMime, kind);
    if (compressed.blob.size > MAX_MEDIA_BYTES) {
      return {
        ok: false,
        error: 'Could not compress image under 5 MB. Please choose a smaller image.',
      };
    }
    const ext = MIME_TO_EXT[compressed.contentType];
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
    workingFile = new File([compressed.blob], `${baseName}.${ext}`, {
      type: compressed.contentType,
    });
    workingMime = compressed.contentType;
    wasCompressed = true;
  }

  let dimensions: { width: number; height: number };
  try {
    dimensions = await measureImageDimensions(workingFile);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Could not decode image file.',
    };
  }

  if (dimensions.width < spec.minWidth || dimensions.height < spec.minHeight) {
    const label = kind === 'avatar' ? 'Profile photo' : 'Banner image';
    return {
      ok: false,
      error: `${label} is too small (${dimensions.width}×${dimensions.height} px). Minimum required is ${spec.minWidth}×${spec.minHeight} px so it stays sharp on mobile and desktop.`,
    };
  }

  if (workingMime === 'image/gif') {
    return {
      ok: true,
      mode: 'gif',
      file: workingFile,
      width: dimensions.width,
      height: dimensions.height,
      wasCompressed,
      originalBytes,
      finalBytes: workingFile.size,
    };
  }

  const moderated = await validateAndModerateImage(workingFile);
  if (!moderated.ok) {
    return { ok: false, error: moderated.error };
  }

  return {
    ok: true,
    mode: 'crop',
    dataUrl: moderated.dataUrl,
    width: dimensions.width,
    height: dimensions.height,
    wasCompressed,
    originalBytes,
    finalBytes: workingFile.size,
  };
}

/**
 * Validates a portrait/event poster without forcing a wide crop.
 * Allows JPEG, PNG, or WebP and automatically compresses images over 5 MB
 * while preserving the poster's natural aspect ratio.
 */
export async function preparePosterForUpload(file: File): Promise<PreparedPosterResult> {
  const spec = MEDIA_SPECS['project-poster'];

  if (file.size > MAX_RAW_INPUT_BYTES) {
    return { ok: false, error: 'Poster file is too large (max 35 MB before auto-compression).' };
  }

  if (/svg/i.test(file.type) || /\.svg$/i.test(file.name)) {
    return {
      ok: false,
      error: 'SVG uploads are not allowed. Use JPG, PNG, or WebP.',
    };
  }

  let detectedMime: AllowedMediaMime;
  try {
    detectedMime = await validateMediaBlob(file, file.name, { allowOversizedRaw: true });
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unsupported poster image file.',
    };
  }

  if (detectedMime === 'image/gif') {
    return {
      ok: false,
      error: 'Poster uploads support JPG, PNG, or WebP images.',
    };
  }

  let workingFile = file;
  let wasCompressed = false;
  const originalBytes = file.size;

  if (file.size > MAX_MEDIA_BYTES) {
    const compressed = await compressIfNeeded(file, detectedMime, 'project-poster');
    if (compressed.blob.size > MAX_MEDIA_BYTES) {
      return {
        ok: false,
        error: 'Could not compress poster under 5 MB. Please try a smaller image.',
      };
    }
    const ext = MIME_TO_EXT[compressed.contentType];
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'poster';
    workingFile = new File([compressed.blob], `${baseName}.${ext}`, {
      type: compressed.contentType,
    });
    wasCompressed = true;
  }

  let dimensions: { width: number; height: number };
  try {
    dimensions = await measureImageDimensions(workingFile);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Could not decode poster image.',
    };
  }

  if (dimensions.width < spec.minWidth || dimensions.height < spec.minHeight) {
    return {
      ok: false,
      error: `Poster image is too small (${dimensions.width}×${dimensions.height} px). Minimum required is ${spec.minWidth}×${spec.minHeight} px so text remains legible.`,
    };
  }

  const moderated = await validateAndModerateImage(workingFile);
  if (!moderated.ok) {
    return { ok: false, error: moderated.error };
  }

  return {
    ok: true,
    file: workingFile,
    width: dimensions.width,
    height: dimensions.height,
    wasCompressed,
    originalBytes,
    finalBytes: workingFile.size,
  };
}

export const ALLOWED_MEDIA_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export type AllowedMediaMime = (typeof ALLOWED_MEDIA_MIME_TYPES)[number];
export type MediaKind = 'avatar' | 'banner' | 'project-banner' | 'project-poster';

export interface UploadMediaAssetInput {
  userId: string;
  fileOrDataUrl: File | Blob | string;
  kind: MediaKind;
}

export interface UploadMediaAssetResult {
  publicUrl: string;
  path: string;
}

const MIME_TO_EXT: Record<AllowedMediaMime, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const KIND_BOUNDS: Record<MediaKind, { maxWidth: number; maxHeight: number }> = {
  avatar: { maxWidth: 512, maxHeight: 512 },
  banner: { maxWidth: 1600, maxHeight: 900 },
  'project-banner': { maxWidth: 1600, maxHeight: 900 },
  'project-poster': { maxWidth: 1600, maxHeight: 2400 },
};

/** Inspect file header magic bytes to confirm real image format (blocks SVG/HTML). */
export function detectImageMime(bytes: Uint8Array): AllowedMediaMime | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'image/png';
  }
  if (
    bytes.length >= 12 &&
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
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38
  ) {
    return 'image/gif';
  }
  return null;
}

function isAllowedMime(mime: string): mime is AllowedMediaMime {
  return (ALLOWED_MEDIA_MIME_TYPES as readonly string[]).includes(mime);
}

function isMissingColumnError(err: unknown, column: string): boolean {
  const dbErr = err as { code?: string; message?: string; details?: string } | null;
  if (!dbErr) return false;
  const text = `${dbErr.message ?? ''} ${dbErr.details ?? ''}`;
  return (
    (dbErr.code === '42703' || dbErr.code === 'PGRST204' || /column/i.test(text)) &&
    new RegExp(column, 'i').test(text)
  );
}

async function resolveBlobFromInput(
  fileOrDataUrl: File | Blob | string
): Promise<{ blob: Blob; fileName?: string }> {
  if (typeof fileOrDataUrl === 'string') {
    const trimmed = fileOrDataUrl.trim();
    if (!trimmed.startsWith('data:')) {
      throw new Error('Invalid image data. Please select an image file to upload.');
    }
    if (/^data:image\/svg\+xml/i.test(trimmed)) {
      throw new Error('SVG uploads are not allowed. Use JPG, PNG, WebP, or GIF.');
    }
    const response = await fetch(trimmed);
    const blob = await response.blob();
    return { blob };
  }

  if (fileOrDataUrl instanceof File) {
    if (/svg/i.test(fileOrDataUrl.type) || /\.svg$/i.test(fileOrDataUrl.name)) {
      throw new Error('SVG uploads are not allowed. Use JPG, PNG, WebP, or GIF.');
    }
    return { blob: fileOrDataUrl, fileName: fileOrDataUrl.name };
  }

  return { blob: fileOrDataUrl };
}

/** Validate size, MIME type, and magic bytes on a media file or blob. */
export async function validateMediaBlob(
  blob: Blob,
  fileName?: string,
  options?: { allowOversizedRaw?: boolean }
): Promise<AllowedMediaMime> {
  if (!blob || blob.size === 0) {
    throw new Error('Please choose a valid image file.');
  }
  const maxAllowedBytes = options?.allowOversizedRaw ? MAX_RAW_INPUT_BYTES : MAX_MEDIA_BYTES;
  if (blob.size > maxAllowedBytes) {
    throw new Error(
      options?.allowOversizedRaw
        ? 'Image file is too large (max 35 MB before auto-compression).'
        : 'Image must be 5MB or smaller.'
    );
  }
  if (/svg/i.test(blob.type) || (fileName && /\.svg$/i.test(fileName))) {
    throw new Error('SVG uploads are not allowed. Use JPG, PNG, WebP, or GIF.');
  }
  if (blob.type && !isAllowedMime(blob.type)) {
    throw new Error('Unsupported image format. Please use JPG, PNG, WebP, or GIF.');
  }

  const headerBytes = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  const detectedMime = detectImageMime(headerBytes);
  if (!detectedMime) {
    throw new Error('File does not match a supported JPG, PNG, WebP, or GIF image.');
  }
  return detectedMime;
}

async function decodeImageSource(blob: Blob): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(blob);
    return {
      width: bitmap.width,
      height: bitmap.height,
      draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
      cleanup: () => bitmap.close(),
    };
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read image data.'));
    reader.readAsDataURL(blob);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error('Could not decode image.'));
    element.src = dataUrl;
  });

  return {
    width: img.width,
    height: img.height,
    draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
    cleanup: () => {},
  };
}

/**
 * Iteratively resize and compress large images client-side on an offscreen canvas
 * until the output fits comfortably under the 5 MB storage limit.
 * Keeps animated GIFs unmodified when already <= 5 MB; oversized GIFs fall back to
 * compressed static WebP/JPEG so uploads never fail the size ceiling.
 */
async function compressIfNeeded(
  blob: Blob,
  mime: AllowedMediaMime,
  kind: MediaKind
): Promise<{ blob: Blob; contentType: AllowedMediaMime }> {
  if (typeof document === 'undefined') {
    return { blob, contentType: mime };
  }
  if (mime === 'image/gif' && blob.size <= MAX_MEDIA_BYTES) {
    return { blob, contentType: mime };
  }

  const { maxWidth, maxHeight } = KIND_BOUNDS[kind];
  let decoded: Awaited<ReturnType<typeof decodeImageSource>> | null = null;

  try {
    decoded = await decodeImageSource(blob);
    const exceedsBounds = decoded.width > maxWidth || decoded.height > maxHeight;
    const exceedsLimit = blob.size > MAX_MEDIA_BYTES;
    const isLargeFile = blob.size > 1.5 * 1024 * 1024;

    if (!exceedsBounds && !isLargeFile && !exceedsLimit) {
      return { blob, contentType: mime };
    }

    const baseScale = Math.min(1, maxWidth / decoded.width, maxHeight / decoded.height);
    const renderAt = async (
      scaleMultiplier: number,
      outputMime: AllowedMediaMime,
      quality: number
    ): Promise<Blob | null> => {
      if (!decoded) return null;
      const effScale = baseScale * scaleMultiplier;
      const targetW = Math.max(1, Math.round(decoded.width * effScale));
      const targetH = Math.max(1, Math.round(decoded.height * effScale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const context = canvas.getContext('2d');
      if (!context) return null;

      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      if (outputMime === 'image/jpeg') {
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, targetW, targetH);
      }
      decoded.draw(context, targetW, targetH);

      return await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, outputMime, quality)
      );
    };

    // Fast path for moderately sized PNGs within limit
    if (mime === 'image/png' && !exceedsLimit) {
      const pngAttempt = await renderAt(1, 'image/png', 0.9);
      if (pngAttempt && pngAttempt.size > 0 && pngAttempt.size <= TARGET_COMPRESSED_BYTES) {
        if (!exceedsBounds && pngAttempt.size >= blob.size) {
          return { blob, contentType: mime };
        }
        return { blob: pngAttempt, contentType: 'image/png' };
      }
    }

    const preferredMimes: AllowedMediaMime[] =
      mime === 'image/jpeg'
        ? ['image/jpeg', 'image/webp']
        : ['image/webp', 'image/jpeg'];
    const scaleSteps = [1, 0.85, 0.72, 0.6, 0.48, 0.36];
    const qualitySteps = [0.88, 0.78, 0.68, 0.56, 0.44];

    let best: { blob: Blob; contentType: AllowedMediaMime } | null = null;

    for (const scaleStep of scaleSteps) {
      for (const quality of qualitySteps) {
        for (const candidateMime of preferredMimes) {
          const attempt = await renderAt(scaleStep, candidateMime, quality);
          if (!attempt || attempt.size === 0) continue;
          if (!best || attempt.size < best.blob.size) {
            best = { blob: attempt, contentType: candidateMime };
          }
          if (attempt.size <= TARGET_COMPRESSED_BYTES) {
            if (!exceedsBounds && !exceedsLimit && attempt.size >= blob.size) {
              return { blob, contentType: mime };
            }
            return { blob: attempt, contentType: candidateMime };
          }
        }
      }
    }

    if (best && (exceedsLimit || exceedsBounds || best.blob.size < blob.size)) {
      return best;
    }

    return { blob, contentType: mime };
  } catch {
    return { blob, contentType: mime };
  } finally {
    decoded?.cleanup();
  }
}

/**
 * Upload an avatar, profile banner, or project banner directly to the public
 * `skillforge-media` Supabase Storage bucket and return its permanent HTTPS URL.
 */
export async function uploadMediaAsset({
  userId,
  fileOrDataUrl,
  kind,
}: UploadMediaAssetInput): Promise<UploadMediaAssetResult> {
  if (!userId) {
    throw new Error('You must be signed in to upload media.');
  }
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase Storage is not configured. Media uploads require an active Supabase connection.');
  }

  const { blob, fileName } = await resolveBlobFromInput(fileOrDataUrl);
  const detectedMime = await validateMediaBlob(blob, fileName, { allowOversizedRaw: true });
  const { blob: preparedBlob, contentType } = await compressIfNeeded(blob, detectedMime, kind);

  if (preparedBlob.size > MAX_MEDIA_BYTES) {
    throw new Error('Compressed image still exceeds the 5MB limit. Please choose a smaller image.');
  }

  const ext = MIME_TO_EXT[contentType];
  const path = `${userId}/${kind}-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, preparedBlob, {
      upsert: true,
      contentType,
    });

  if (uploadError) {
    throw new Error(uploadError.message || 'Failed to upload image to Supabase Storage.');
  }

  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  const publicUrl = data?.publicUrl?.trim() || '';

  if (!publicUrl || !/^https?:\/\//i.test(publicUrl)) {
    throw new Error('Storage upload succeeded but did not return a valid public URL.');
  }

  return { publicUrl, path };
}

/**
 * Upload a profile avatar or banner to `skillforge-media` and persist its URL
 * directly on `public.profiles`.
 */
export async function uploadProfileMedia(
  userId: string,
  fileOrDataUrl: File | Blob | string,
  kind: 'avatar' | 'banner'
): Promise<string> {
  const { publicUrl } = await uploadMediaAsset({ userId, fileOrDataUrl, kind });
  const column = kind === 'avatar' ? 'avatar_url' : 'banner_url';

  const { error } = await supabase
    .from('profiles')
    .update({ [column]: publicUrl })
    .eq('id', userId);

  if (error) {
    throw new Error(error.message || `Failed to save ${kind} URL to your profile.`);
  }

  return publicUrl;
}

/**
 * Upload a project banner to `skillforge-media`. When `projectId` is supplied,
 * also persists `banner_url` and `cover_seed` on `public.organizations_or_projects`.
 */
export async function uploadProjectBanner(
  userId: string,
  fileOrDataUrl: File | Blob | string,
  projectId?: string
): Promise<string> {
  const { publicUrl } = await uploadMediaAsset({
    userId,
    fileOrDataUrl,
    kind: 'project-banner',
  });

  if (projectId) {
    const { error } = await supabase
      .from('organizations_or_projects')
      .update({ banner_url: publicUrl, cover_seed: publicUrl })
      .eq('id', projectId);

    if (error) {
      if (isMissingColumnError(error, 'banner_url')) {
        const { error: fallbackError } = await supabase
          .from('organizations_or_projects')
          .update({ cover_seed: publicUrl })
          .eq('id', projectId);

        if (fallbackError && !isMissingColumnError(fallbackError, 'cover_seed')) {
          throw new Error(fallbackError.message || 'Failed to update project banner.');
        }
      } else {
        throw new Error(error.message || 'Failed to update project banner.');
      }
    }
  }

  return publicUrl;
}

/**
 * Upload an uncropped portrait project poster to `skillforge-media` at
 * `${userId}/project-poster-${timestamp}.${ext}`. When `projectId` is supplied,
 * also persists `poster_url` on `public.organizations_or_projects`.
 */
export async function uploadProjectPoster(
  userId: string,
  fileOrDataUrl: File | Blob | string,
  projectId?: string
): Promise<string> {
  const { publicUrl } = await uploadMediaAsset({
    userId,
    fileOrDataUrl,
    kind: 'project-poster',
  });

  if (projectId) {
    const { error } = await supabase
      .from('organizations_or_projects')
      .update({ poster_url: publicUrl })
      .eq('id', projectId);

    if (error && !isMissingColumnError(error, 'poster_url')) {
      throw new Error(error.message || 'Failed to update project poster.');
    }
  }

  return publicUrl;
}
