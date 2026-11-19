'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';

const EASE = [0.22, 1, 0.36, 1] as const;
const MotionSpan = motion.span as any;
const MotionDiv = motion.div as any;

export function BorderBeam({
  className = '',
  active = true,
}: {
  className?: string;
  active?: boolean;
}) {
  const reduced = useReducedMotion();
  if (!active) return null;

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] ${className}`}
    >
      <MotionSpan
        className="absolute inset-[-120%] rounded-[inherit]"
        style={{
          background:
            'conic-gradient(from 0deg, transparent 0deg, #F59E0B 36deg, #FF5E3A 76deg, transparent 132deg)',
          WebkitMask:
            'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
          WebkitMaskComposite: 'xor' as const,
          maskComposite: 'exclude' as const,
          padding: 1,
        }}
        animate={reduced ? undefined : { rotate: 360 }}
        transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
      />
    </span>
  );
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
  const inView = useInView(ref, { once: true, margin: '-60px' });
  const reduced = useReducedMotion();

  return (
    <MotionDiv
      ref={ref}
      className={className}
      initial={reduced ? false : { opacity: 0, y: 18, filter: 'blur(4px)' }}
      animate={
        reduced || inView
          ? { opacity: 1, y: 0, filter: 'blur(0px)' }
          : { opacity: 0, y: 18, filter: 'blur(4px)' }
      }
      transition={{ duration: 0.5, delay: reduced ? 0 : delay, ease: EASE }}
    >
      {children}
    </MotionDiv>
  );
}

export function NumberTicker({
  value,
  className = '',
  duration = 900,
  suffix = '',
}: {
  value: number;
  className?: string;
  duration?: number;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (reduced) {
      setDisplay(value);
      return;
    }
    if (!inView) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration, inView, reduced, value]);

  return (
    <span ref={ref} className={`font-mono tabular-nums ${className}`}>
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
  const dragRef = useRef<{ x: number; start: number } | null>(null);
  const draggedRef = useRef(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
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
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  useEffect(() => {
    if (reduced) return;
    let frame = 0;
    let last = performance.now();

    const tick = (now: number) => {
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

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduced]);

  const pause = (hover: boolean, focus: boolean) => {
    hoverRef.current = hover;
    focusRef.current = focus;
    pausedRef.current =
      (pauseOnHover && hover) || (pauseOnFocus && focus);
  };

  return (
    <div
      ref={containerRef}
      className={`relative ${reduced ? 'sf-marquee-scroll overflow-x-auto overflow-y-hidden' : 'overflow-hidden'} ${className}`}
      onMouseEnter={() => pause(true, focusRef.current)}
      onMouseLeave={() => pause(false, focusRef.current)}
      onFocusCapture={() => pause(hoverRef.current, true)}
      onBlurCapture={() => pause(hoverRef.current, false)}
      onPointerDown={(event) => {
        if (reduced) return;
        dragRef.current = { x: event.clientX, start: offsetRef.current };
        draggedRef.current = false;
        pausedRef.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (reduced || !dragRef.current) return;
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
        if (reduced) return;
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
      style={{ touchAction: reduced ? 'pan-x' : 'pan-y' }}
    >
      <div ref={trackRef} className="flex w-max items-center gap-3 will-change-transform">
        <div className="flex shrink-0 items-center gap-3">{children}</div>
        <div className="flex shrink-0 items-center gap-3" aria-hidden="true" inert>
          {children}
        </div>
      </div>
    </div>
  );
}

export function Aurora({ className = '' }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      <div
        className="absolute -left-1/4 -top-1/3 h-[70vh] w-[80vw] rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse at center, color-mix(in srgb, var(--sf-indigo) 22%, transparent), transparent 68%)',
        }}
      />
      <div
        className="absolute -right-1/4 top-0 h-[55vh] w-[65vw] rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse at center, color-mix(in srgb, var(--sf-action) 16%, transparent), transparent 70%)',
        }}
      />
    </div>
  );
}
