/**
 * Sanitizes user- or database-supplied URLs before rendering them in <a href> or <Link href>.
 * Blocks javascript:, data:, vbscript:, protocol-relative //, and control characters to prevent stored XSS.
 */

const CONTROL_CHAR_REGEX = /[\u0000-\u001f\u007f]/;

export function sanitizeExternalHref(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;

  const trimmed = raw.trim();
  if (!trimmed || CONTROL_CHAR_REGEX.test(trimmed)) return null;

  // Allow safe internal relative paths (starting with single '/')
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.includes('\\') || /%2f%2f|%5c/i.test(trimmed)) {
      return null;
    }
    return trimmed;
  }

  // Allow strictly http:// or https:// external URLs
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
