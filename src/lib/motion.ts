// Shared motion primitives for the scroll & reveal architecture.

export function makeCubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const a = (p1: number, p2: number) => 1 - 3 * p2 + 3 * p1;
  const b = (p1: number, p2: number) => 3 * p2 - 6 * p1;
  const c = (p1: number) => 3 * p1;
  const calc = (t: number, p1: number, p2: number) => ((a(p1, p2) * t + b(p1, p2)) * t + c(p1)) * t;
  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let mid = t;
    for (let i = 0; i < 10; i += 1) {
      const x = calc(mid, x1, x2);
      if (Math.abs(x - t) < 1e-5) break;
      if (x < t) lo = mid;
      else hi = mid;
      mid = (lo + hi) / 2;
    }
    return calc(mid, y1, y2);
  };
}

/** Shared entry/glide curve. */
export const SF_EASE = makeCubicBezier(0.22, 1, 0.36, 1);

let activeFrame = 0;
let cancelActiveGlide: (() => void) | null = null;

/**
 * Interruptible rAF glide with an ease-out curve. Cancels immediately on user
 * wheel, touch, or key input, and uses instant jumps when reduced motion is active.
 */
export function glideToY(targetY: number, options: { reduced?: boolean; duration?: number } = {}) {
  if (typeof window === 'undefined') return;
  const { reduced = false, duration = 480 } = options;
  if (activeFrame) window.cancelAnimationFrame(activeFrame);
  cancelActiveGlide?.();

  const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const target = Math.max(0, Math.min(targetY, maxY));
  const startY = window.scrollY;
  const delta = target - startY;

  if (reduced || Math.abs(delta) < 2) {
    window.scrollTo({ top: target, behavior: 'auto' });
    return;
  }

  let cancelled = false;
  const stop = () => {
    cancelled = true;
    if (activeFrame) window.cancelAnimationFrame(activeFrame);
    activeFrame = 0;
    cleanup();
  };
  const cleanup = () => {
    window.removeEventListener('wheel', stop);
    window.removeEventListener('touchstart', stop);
    window.removeEventListener('keydown', stop);
    if (cancelActiveGlide === stop) cancelActiveGlide = null;
  };

  cancelActiveGlide = stop;
  window.addEventListener('wheel', stop, { passive: true, once: true });
  window.addEventListener('touchstart', stop, { passive: true, once: true });
  window.addEventListener('keydown', stop, { passive: true, once: true });

  const startedAt = performance.now();
  const tick = (now: number) => {
    if (cancelled) return;
    const progress = Math.min(1, (now - startedAt) / duration);
    window.scrollTo(0, startY + delta * SF_EASE(progress));
    if (progress < 1) {
      activeFrame = window.requestAnimationFrame(tick);
    } else {
      cleanup();
    }
  };
  activeFrame = window.requestAnimationFrame(tick);
}

export function glideToId(id: string, options: { reduced?: boolean; offset?: number } = {}) {
  if (typeof document === 'undefined') return;
  const element = document.getElementById(id);
  if (!element) return;
  const offset = options.offset ?? 72;
  glideToY(element.getBoundingClientRect().top + window.scrollY - offset, options);
}

export function glideToTop(options: { reduced?: boolean } = {}) {
  glideToY(0, options);
}
