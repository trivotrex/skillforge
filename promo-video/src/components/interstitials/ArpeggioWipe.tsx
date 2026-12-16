import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { THEME_PALETTES, ThemeMode } from '../../data/promoContent';
import { FAST_TO_GLIDE, SLOW_TO_FAST, nonLinearInterpolate } from '../../lib/motion';

interface ArpeggioWipeProps {
  /** Frame relative to the wipe's own sequence or offset. */
  localFrame?: number;
  /** Duration of the full wipe cascade (12–18 frames recommended). */
  duration?: number;
  theme?: ThemeMode;
  accent?: 'coral' | 'crimson';
  bars?: number;
  diagonal?: boolean;
  direction?: 'ltr' | 'rtl';
}

/**
 * 8–12 piano-key structural bars sweeping across the viewport in a rapid
 * staggered cascade using strictly SkillForge website colors.
 */
export const ArpeggioWipe: React.FC<ArpeggioWipeProps> = ({
  localFrame,
  duration = 18,
  theme = 'light',
  accent = 'coral',
  bars = 10,
  diagonal = true,
  direction = 'ltr',
}) => {
  const ctxFrame = useCurrentFrame();
  const frame = localFrame ?? ctxFrame;
  if (frame < 0 || frame > duration) {
    return null;
  }

  const t = THEME_PALETTES[theme];
  const primaryHex = accent === 'crimson' ? t.crimson : t.accent;
  const secondaryHex = accent === 'crimson' ? t.accent : t.crimson;

  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        zIndex: 92,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: diagonal ? '-12% -16%' : 0,
          display: 'flex',
          flexDirection: 'row',
          transform: diagonal ? 'skewX(-11deg)' : undefined,
        }}
      >
        {Array.from({ length: bars }, (_, idx) => {
          const orderIdx = direction === 'rtl' ? bars - 1 - idx : idx;
          const enterDelay = Math.min(orderIdx * 1.1, duration * 0.42);
          const sweepDur = Math.max(6, duration - enterDelay);
          const half = enterDelay + sweepDur * 0.5;

          const p =
            frame <= half
              ? nonLinearInterpolate(frame, [enterDelay, half], [0, 1], FAST_TO_GLIDE)
              : nonLinearInterpolate(
                  frame,
                  [half, enterDelay + sweepDur],
                  [1, 2],
                  SLOW_TO_FAST
                );

          const scaleY = p <= 1 ? p : 2 - p;
          const isLeadPrimary =
            idx === Math.floor(bars * 0.3) || idx === Math.floor(bars * 0.7);
          const isLeadSecondary = idx === Math.floor(bars * 0.5);
          const barBg = isLeadPrimary
            ? primaryHex
            : isLeadSecondary
              ? secondaryHex
              : idx % 2 === 0
                ? t.surface
                : t.elevated;

          return (
            <div
              key={idx}
              style={{
                flex: 1,
                height: '100%',
                backgroundColor: barBg,
                borderRight: `1px solid ${t.borderStrong}`,
                transform: `scaleY(${Math.max(0, Math.min(1, scaleY))})`,
                transformOrigin: p <= 1 ? 'bottom center' : 'top center',
                opacity: interpolate(scaleY, [0, 0.08, 1], [0, 1, 1]),
              }}
            />
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
