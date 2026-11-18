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
  const [display, setDisplay] = useState(reduced ? value : 0);

  useEffect(() => {
    if (!inView) return;
    if (reduced) {
      setDisplay(value);
      return;
    }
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
  speed = 34,
  pauseOnHover = true,
  pauseOnFocus = true,
}: {
  children: React.ReactNode;
  className?: string;
  speed?: number;
  pauseOnHover?: boolean;
  pauseOnFocus?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef(0);
  const pausedRef = useRef(false);
  const hoverRef = useRef(false);
  const focusRef = useRef(false);
  const dragRef = useRef<{ x: number; start: number } | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const delta = Math.min(64, now - last);
      last = now;
      const paused = pausedRef.current || dragRef.current;
      if (!paused) {
        offsetRef.current -= (speed * delta) / 1000;
        if (offsetRef.current <= -50) offsetRef.current += 50;
        if (trackRef.current) {
          trackRef.current.style.transform = `translate3d(${offsetRef.current}%, 0, 0)`;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduced, speed]);

  const pause = (hover: boolean, focus: boolean) => {
    hoverRef.current = hover;
    focusRef.current = focus;
    pausedRef.current =
      (pauseOnHover && hover) || (pauseOnFocus && focus);
  };

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden ${className}`}
      onMouseEnter={() => pause(true, focusRef.current)}
      onMouseLeave={() => pause(false, focusRef.current)}
      onFocusCapture={() => pause(hoverRef.current, true)}
      onBlurCapture={() => pause(hoverRef.current, false)}
      onPointerDown={(event) => {
        dragRef.current = { x: event.clientX, start: offsetRef.current };
        pausedRef.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (!dragRef.current || !containerRef.current) return;
        const width = containerRef.current.getBoundingClientRect().width || 1;
        offsetRef.current =
          dragRef.current.start + ((event.clientX - dragRef.current.x) / width) * 50;
        if (trackRef.current) {
          trackRef.current.style.transform = `translate3d(${offsetRef.current}%, 0, 0)`;
        }
      }}
      onPointerUp={() => {
        dragRef.current = null;
        pausedRef.current = (pauseOnHover && hoverRef.current) || (pauseOnFocus && focusRef.current);
      }}
      onPointerCancel={() => {
        dragRef.current = null;
        pausedRef.current = false;
      }}
      style={{ touchAction: 'pan-y' }}
    >
      <div ref={trackRef} className="flex w-max gap-3 will-change-transform">
        <div className="flex shrink-0 gap-3">{children}</div>
        <div className="flex shrink-0 gap-3" aria-hidden="true">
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
