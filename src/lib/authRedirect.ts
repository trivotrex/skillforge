/**
 * Strict internal redirect allowlist and OAuth handshake state validation.
 * Prevents Open Redirect and CSRF token-hijacking attacks on /auth/callback.
 */

const OAUTH_HANDSHAKE_STORAGE_KEY = 'skillforge_oauth_handshake_v1';
const OAUTH_HANDSHAKE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const DEFAULT_FALLBACK_PATH = '/dashboard';

/**
 * Exact routes and route prefixes permitted as post-authentication destinations.
 * Never include /auth/*, /api/*, or protocol-relative / external paths.
 */
const ALLOWED_EXACT_ROUTES = new Set<string>([
  '/',
  '/dashboard',
  '/onboarding',
  '/opportunities',
  '/talent',
  '/messages',
  '/settings',
  '/pricing',
  '/admin',
  '/about',
  '/help',
  '/contact',
  '/privacy',
  '/terms',
  '/profile',
  '/projects/create',
]);

const ALLOWED_DYNAMIC_PREFIXES = [
  '/projects/',
  '/profile/',
] as const;

const CONTROL_CHAR_REGEX = /[\u0000-\u001f\u007f]/;

function isAllowedPathname(pathname: string): boolean {
  if (!pathname.startsWith('/') || pathname.startsWith('//')) return false;
  if (pathname.startsWith('/auth/') || pathname === '/auth') return false;
  if (pathname.startsWith('/api/') || pathname === '/api') return false;

  if (ALLOWED_EXACT_ROUTES.has(pathname)) return true;

  for (const prefix of ALLOWED_DYNAMIC_PREFIXES) {
    if (pathname.startsWith(prefix) && pathname.length > prefix.length) {
      // Disallow path traversal segments like /projects/../api
      const rest = pathname.slice(prefix.length);
      if (!rest.includes('..') && !rest.includes('//')) {
        return true;
      }
    }
  }

  return false;
}

export function isValidAppRedirect(raw: string | null | undefined): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (
    !trimmed ||
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    CONTROL_CHAR_REGEX.test(trimmed) ||
    /%2f%2f|%5c/i.test(trimmed)
  ) {
    return false;
  }
  try {
    const sentinelOrigin = 'https://skillforge.local';
    const parsed = new URL(trimmed, sentinelOrigin);
    return parsed.origin === sentinelOrigin && isAllowedPathname(parsed.pathname);
  } catch {
    return false;
  }
}

/**
 * Validates and normalizes an internal app redirect target against the strict route allowlist.
 * Always returns a safe relative path (never an external URL or protocol-relative URL).
 */
export function sanitizeAppRedirect(
  raw: string | null | undefined,
  fallback: string = DEFAULT_FALLBACK_PATH
): string {
  const safeFallback = isAllowedPathname(fallback) ? fallback : DEFAULT_FALLBACK_PATH;
  if (!isValidAppRedirect(raw)) return safeFallback;

  const trimmed = (raw as string).trim();
  const sentinelOrigin = 'https://skillforge.local';
  const parsed = new URL(trimmed, sentinelOrigin);
  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}

interface StoredOAuthHandshake {
  nonce: string;
  nextPath: string;
  createdAt: number;
}

function generateCryptoNonce(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`;
}

/**
 * Creates a single-use browser-bound OAuth handshake and returns the exact static
 * callback URL (${origin}/auth/callback) without untrusted redirect query params.
 */
export function createOAuthHandshake(nextPath: string = DEFAULT_FALLBACK_PATH): {
  nonce: string;
  callbackUrl: string;
  nextPath: string;
} {
  const safeNext = sanitizeAppRedirect(nextPath, DEFAULT_FALLBACK_PATH);
  const nonce = generateCryptoNonce();

  if (typeof window !== 'undefined') {
    try {
      const payload: StoredOAuthHandshake = {
        nonce,
        nextPath: safeNext,
        createdAt: Date.now(),
      };
      window.sessionStorage.setItem(OAUTH_HANDSHAKE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // sessionStorage may be unavailable in restricted contexts
    }
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return {
    nonce,
    nextPath: safeNext,
    callbackUrl: `${origin}/auth/callback`,
  };
}

export interface ConsumedOAuthHandshake {
  /** True when a valid, unexpired handshake existed in this browser session. */
  hasValidHandshake: boolean;
  /** Safe allowlisted destination path. */
  nextPath: string;
  /** True if an untrusted external or disallowed redirect query param was detected. */
  tamperedRedirectDetected: boolean;
}

/**
 * Consumes the single-use OAuth handshake stored prior to signInWithOAuth.
 * Never trusts untrusted ?next= or ?redirect= query strings from the callback URL.
 */
export function consumeOAuthHandshake(
  untrustedQueryNext?: string | null,
  untrustedQueryRedirect?: string | null
): ConsumedOAuthHandshake {
  let tamperedRedirectDetected = false;

  const inspectUntrusted = (val?: string | null) => {
    if (!val) return;
    if (!isValidAppRedirect(val)) {
      tamperedRedirectDetected = true;
    }
  };

  inspectUntrusted(untrustedQueryNext);
  inspectUntrusted(untrustedQueryRedirect);

  if (typeof window === 'undefined') {
    return {
      hasValidHandshake: false,
      nextPath: DEFAULT_FALLBACK_PATH,
      tamperedRedirectDetected,
    };
  }

  try {
    const raw = window.sessionStorage.getItem(OAUTH_HANDSHAKE_STORAGE_KEY);
    window.sessionStorage.removeItem(OAUTH_HANDSHAKE_STORAGE_KEY);

    if (!raw) {
      return {
        hasValidHandshake: false,
        nextPath: DEFAULT_FALLBACK_PATH,
        tamperedRedirectDetected,
      };
    }

    const parsed = JSON.parse(raw) as Partial<StoredOAuthHandshake>;
    const isFresh =
      typeof parsed.createdAt === 'number' &&
      Date.now() - parsed.createdAt >= 0 &&
      Date.now() - parsed.createdAt <= OAUTH_HANDSHAKE_TTL_MS;

    if (!isFresh || typeof parsed.nonce !== 'string' || parsed.nonce.length < 16) {
      return {
        hasValidHandshake: false,
        nextPath: DEFAULT_FALLBACK_PATH,
        tamperedRedirectDetected,
      };
    }

    return {
      hasValidHandshake: true,
      nextPath: sanitizeAppRedirect(parsed.nextPath, DEFAULT_FALLBACK_PATH),
      tamperedRedirectDetected,
    };
  } catch {
    return {
      hasValidHandshake: false,
      nextPath: DEFAULT_FALLBACK_PATH,
      tamperedRedirectDetected,
    };
  }
}
