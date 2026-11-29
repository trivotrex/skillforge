'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';

const EASE = [0.22, 1, 0.36, 1] as const;
const MotionDiv = motion.div as any;

export function BorderBeam(_props: {
  className?: string;
  active?: boolean;
}) {
  void _props;
  return null;
}

export function BlurFade({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const reduced = useReducedMotion();

  return (
    <MotionDiv
      ref={ref}
      className={className}
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={
        reduced || inView
          ? { opacity: 1, y: 0 }
          : { opacity: 0, y: 8 }
      }
      transition={{ duration: 0.32, delay: reduced ? 0 : delay, ease: EASE }}
    >
      {children}
    </MotionDiv>
  );
}

export function NumberTicker({
  value,
  className = '',
  duration = 420,
  suffix = '',
}: {
  value: number;
  className?: string;
  duration?: number;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-20px' });
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (reduced || value === 0 || !inView) {
      setDisplay(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.max(0, Math.round(value * eased)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration, inView, reduced, value]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {display}
      {suffix}
    </span>
  );
}

export function Marquee({
  children,
  className = '',
  speed = 28,
  pauseOnHover = true,
  pauseOnFocus = true,
}: {
  children: React.ReactNode;
  className?: string;
  /** Pixels per second. */
  speed?: number;
  pauseOnHover?: boolean;
  pauseOnFocus?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef(0);
  const loopWidthRef = useRef(0);
  const speedRef = useRef(speed);
  const currentSpeedRef = useRef(speed);
  const pausedRef = useRef(false);
  const hoverRef = useRef(false);
  const focusRef = useRef(false);
  const visibleRef = useRef(true);
  const dragRef = useRef<{ x: number; start: number } | null>(null);
  const draggedRef = useRef(false);
  const reduced = useReducedMotion();
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const useNativeScroll = Boolean(reduced || isMobileViewport);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    if (useNativeScroll) return;
    const track = trackRef.current;
    if (!track) return;

    const measure = () => {
      const firstSet = track.firstElementChild as HTMLElement | null;
      if (!firstSet) return;
      const gap = parseFloat(getComputedStyle(track).columnGap || '0') || 12;
      loopWidthRef.current = firstSet.getBoundingClientRect().width + gap;
    };

    measure();
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (observer) {
      observer.observe(track);
      const firstSet = track.firstElementChild;
      if (firstSet) observer.observe(firstSet);
    }
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [useNativeScroll]);

  useEffect(() => {
    if (useNativeScroll) {
      if (trackRef.current) trackRef.current.style.transform = '';
      return;
    }
    const container = containerRef.current;
    if (!container) return;

    let frame = 0;
    let last = performance.now();

    const tick = (now: number) => {
      frame = 0;
      if (!visibleRef.current || document.hidden) return;
      const deltaSec = Math.min(64, now - last) / 1000;
      last = now;
      const loopWidth = loopWidthRef.current;
      const targetSpeed =
        pausedRef.current || dragRef.current ? 0 : Math.max(0, speedRef.current);
      currentSpeedRef.current +=
        (targetSpeed - currentSpeedRef.current) * Math.min(1, deltaSec * 10);

      if (loopWidth > 0 && trackRef.current) {
        offsetRef.current -= currentSpeedRef.current * deltaSec;
        if (offsetRef.current <= -loopWidth) offsetRef.current += loopWidth;
        if (offsetRef.current > 0) offsetRef.current -= loopWidth;
        trackRef.current.style.transform = `translate3d(${offsetRef.current}px, 0, 0)`;
      }

      frame = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (!frame && visibleRef.current && !document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(([entry]) => {
            visibleRef.current = entry.isIntersecting;
            if (visibleRef.current) wake();
            else if (frame) {
              cancelAnimationFrame(frame);
              frame = 0;
            }
          })
        : null;
    io?.observe(container);

    const onVisibility = () => {
      if (document.hidden && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else {
        wake();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    wake();
    return () => {
      if (frame) cancelAnimationFrame(frame);
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [useNativeScroll]);

  const pause = (hover: boolean, focus: boolean) => {
    hoverRef.current = hover;
    focusRef.current = focus;
    pausedRef.current =
      (pauseOnHover && hover) || (pauseOnFocus && focus);
  };

  return (
    <div
      ref={containerRef}
      className={`relative ${
        useNativeScroll
          ? 'sf-marquee-scroll snap-x snap-mandatory overflow-x-auto overflow-y-hidden'
          : 'overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]'
      } ${className}`}
      onMouseEnter={() => pause(true, focusRef.current)}
      onMouseLeave={() => pause(false, focusRef.current)}
      onFocusCapture={() => pause(hoverRef.current, true)}
      onBlurCapture={() => pause(hoverRef.current, false)}
      onPointerDown={(event) => {
        if (useNativeScroll) return;
        dragRef.current = { x: event.clientX, start: offsetRef.current };
        draggedRef.current = false;
        pausedRef.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (useNativeScroll || !dragRef.current) return;
        const delta = event.clientX - dragRef.current.x;
        if (Math.abs(delta) > 4) draggedRef.current = true;
        offsetRef.current = dragRef.current.start + delta;
        const loopWidth = loopWidthRef.current;
        if (loopWidth > 0) {
          while (offsetRef.current <= -loopWidth) offsetRef.current += loopWidth;
          while (offsetRef.current > 0) offsetRef.current -= loopWidth;
        }
        if (trackRef.current) {
          trackRef.current.style.transform = `translate3d(${offsetRef.current}px, 0, 0)`;
        }
      }}
      onPointerUp={() => {
        if (useNativeScroll) return;
        dragRef.current = null;
        pausedRef.current =
          (pauseOnHover && hoverRef.current) || (pauseOnFocus && focusRef.current);
        window.setTimeout(() => {
          draggedRef.current = false;
        }, 0);
      }}
      onPointerCancel={() => {
        dragRef.current = null;
        draggedRef.current = false;
        pausedRef.current = false;
      }}
      onClickCapture={(event) => {
        if (!draggedRef.current) return;
        event.preventDefault();
        event.stopPropagation();
        draggedRef.current = false;
      }}
      style={{ touchAction: useNativeScroll ? 'pan-x pan-y' : 'pan-y' }}
    >
      <div ref={trackRef} className="flex w-max items-center gap-3 will-change-transform">
        <div className="flex shrink-0 items-center gap-3">{children}</div>
        {!useNativeScroll && (
          <div className="flex shrink-0 items-center gap-3" aria-hidden="true" inert>
            {children}
          </div>
        )}
      </div>
    </div>
  );
}

export function Aurora(_props: { className?: string }) {
  void _props;
  return null;
}
