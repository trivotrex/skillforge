'use client';

import React, { useCallback, useRef, useState } from 'react';
import {
  getCardThemeSpec,
  normalizeCardEffects,
  normalizeCardTheme,
  type CardEffectId,
  type CardThemeId,
} from '@/lib/cardThemes';
import { useMotionPreference } from '@/components/motion/MotionProvider';

interface CardStyleWrapperProps {
  themeId?: CardThemeId | string | null;
  effects?: CardEffectId[] | string[] | null;
  className?: string;
  children: React.ReactNode;
}

const SPARKS = [
  { left: '12%', size: 4, delay: '0s', dur: '3.2s', drift: '10px' },
  { left: '26%', size: 3, delay: '0.9s', dur: '3.8s', drift: '-12px' },
  { left: '44%', size: 5, delay: '1.6s', dur: '3.0s', drift: '8px' },
  { left: '63%', size: 3.5, delay: '0.4s', dur: '3.5s', drift: '-10px' },
  { left: '78%', size: 4.5, delay: '2.1s', dur: '3.3s', drift: '14px' },
  { left: '90%', size: 3, delay: '1.2s', dur: '4.0s', drift: '-8px' },
];

const STARS = [
  { top: '10%', left: '8%', size: 12, delay: '0s', dur: '2.4s' },
  { top: '14%', right: '11%', size: 14, delay: '0.7s', dur: '3.1s' },
  { top: '52%', right: '6%', size: 10, delay: '1.3s', dur: '2.7s' },
  { bottom: '16%', left: '14%', size: 11, delay: '1.9s', dur: '3.3s' },
  { bottom: '12%', right: '22%', size: 13, delay: '0.4s', dur: '2.9s' },
];

export function CardStyleWrapper({
  themeId,
  effects,
  className = '',
  children,
}: CardStyleWrapperProps) {
  const { explicitReduced } = useMotionPreference();
  const normalizedTheme = normalizeCardTheme(themeId);
  const normalizedEffects = normalizeCardEffects(effects);
  const spec = getCardThemeSpec(normalizedTheme);
  const effectSet = new Set(normalizedEffects);

  const hasTilt = effectSet.has('tilt-3d') && !explicitReduced;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [tiltStyle, setTiltStyle] = useState<{
    rx: number;
    ry: number;
    gx: number;
    gy: number;
    active: boolean;
  }>({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!hasTilt || event.pointerType === 'touch') return;
      const el = wrapperRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      const ry = (px - 0.5) * 9;
      const rx = (0.5 - py) * 8;
      setTiltStyle({ rx, ry, gx: px * 100, gy: py * 100, active: true });
    },
    [hasTilt]
  );

  const handlePointerLeave = useCallback(() => {
    if (!hasTilt) return;
    setTiltStyle((prev) => (prev.active ? { rx: 0, ry: 0, gx: 50, gy: 50, active: false } : prev));
  }, [hasTilt]);

  const animateFx = !explicitReduced;
  const styleVars = {
    '--sf-card-fx-accent': spec.accentHex,
    '--sf-card-fx-secondary': spec.secondaryHex,
    ...(hasTilt
      ? {
          transform: tiltStyle.active
            ? `perspective(900px) rotateX(${tiltStyle.rx.toFixed(2)}deg) rotateY(${tiltStyle.ry.toFixed(2)}deg) translateZ(0)`
            : 'perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0)',
          transition: tiltStyle.active
            ? 'transform 90ms ease-out'
            : 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
        }
      : {}),
  } as React.CSSProperties;

  return (
    <div
      ref={wrapperRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      data-sf-card-theme={normalizedTheme}
      data-sf-card-effects={normalizedEffects.join(',')}
      style={styleVars}
      className={`sf-card-styled relative flex h-full min-w-0 max-w-full flex-col overflow-hidden rounded-2xl border ${
        normalizedTheme !== 'default' ? spec.surfaceClass : ''
      } ${effectSet.has('neon-glow') && animateFx ? 'sf-fx-neon-glow' : ''} ${className}`}
    >
      {/* Background FX Layer (always behind card content, never blocks clicks) */}
      {animateFx && effectSet.has('aurora-wave') && (
        <div aria-hidden="true" className="sf-fx-aurora-ribbon" />
      )}

      {animateFx && effectSet.has('shimmer-foil') && (
        <div aria-hidden="true" className="sf-fx-shimmer-foil" />
      )}

      {animateFx && effectSet.has('floating-sparks') && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {SPARKS.map((spark, idx) => (
            <span
              key={idx}
              className="sf-fx-spark-dot"
              style={
                {
                  left: spark.left,
                  width: `${spark.size}px`,
                  height: `${spark.size}px`,
                  animationDelay: spark.delay,
                  '--spark-dur': spark.dur,
                  '--spark-drift': spark.drift,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {animateFx && effectSet.has('starfield-twinkle') && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {STARS.map((star, idx) => (
            <svg
              key={idx}
              width={star.size}
              height={star.size}
              viewBox="0 0 16 16"
              fill="currentColor"
              className="sf-fx-star-glint"
              style={
                {
                  top: star.top,
                  bottom: star.bottom,
                  left: star.left,
                  right: star.right,
                  animationDelay: star.delay,
                  '--star-dur': star.dur,
                } as React.CSSProperties
              }
            >
              <path d="M8 0L9.7 6.3L16 8L9.7 9.7L8 16L6.3 9.7L0 8L6.3 6.3L8 0Z" />
            </svg>
          ))}
        </div>
      )}

      {/* Card content stays crisp on top */}
      <div className="relative z-10 flex h-full min-w-0 flex-1 flex-col justify-between">
        {children}
      </div>

      {/* Foreground FX Layer (glisten sweep, 3D specular glare, rotating conic border) */}
      {animateFx && effectSet.has('glisten') && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-[inherit]">
          <div className="sf-fx-glisten-beam" />
        </div>
      )}

      {hasTilt && tiltStyle.active && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 rounded-[inherit]"
          style={{
            background: `radial-gradient(circle at ${tiltStyle.gx}% ${tiltStyle.gy}%, rgba(255,255,255,0.22), transparent 52%)`,
          }}
        />
      )}

      {animateFx && effectSet.has('animated-border') && (
        <div aria-hidden="true" className="sf-fx-border-mask z-30">
          <div className="sf-fx-border-spinner" />
        </div>
      )}
    </div>
  );
}
