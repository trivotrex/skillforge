import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { THEME_PALETTES, ThemeMode } from '../../data/promoContent';
import { FONT_MONO } from '../../lib/fonts';
import {
  ECLIPSE_EASE,
  FAST_TO_GLIDE,
  camera3DTransform,
  nonLinearInterpolate,
} from '../../lib/motion';

interface MacroLensCutawayProps {
  theme: ThemeMode;
  isVertical: boolean;
  accent?: 'coral' | 'crimson';
  tag: string;
  duration: number;
  localFrame?: number;
  dollyFrom?: number;
  dollyTo?: number;
  rx?: number;
  ry?: number;
  rzFrom?: number;
  rzTo?: number;
  txFrom?: number;
  txTo?: number;
  children: React.ReactNode;
}

/**
 * Extreme tilted macro focus stage over crisp 1px drafting grid (zero blurred
 * ghost text bleeding behind cards) and safe-zone aligned viewfinder brackets.
 */
export const MacroLensCutaway: React.FC<MacroLensCutawayProps> = ({
  theme,
  isVertical,
  accent = 'coral',
  tag,
  duration,
  localFrame,
  dollyFrom = 0.98,
  dollyTo = 1.06,
  rx = 5,
  ry = -7,
  rzFrom = -2,
  rzTo = -0.5,
  txFrom = 20,
  txTo = -14,
  children,
}) => {
  const ctxFrame = useCurrentFrame();
  const frame = localFrame ?? ctxFrame;
  const t = THEME_PALETTES[theme];
  const accentHex = accent === 'crimson' ? t.crimson : t.accent;

  const snapIn = nonLinearInterpolate(frame, [0, 10], [1.12, 1], FAST_TO_GLIDE);
  const creep = nonLinearInterpolate(frame, [0, Math.max(1, duration)], [0, 1], ECLIPSE_EASE);

  const scale = interpolate(creep, [0, 1], [dollyFrom, dollyTo]) * snapIn;
  const rz = interpolate(creep, [0, 1], [rzFrom, rzTo]);
  const tx = interpolate(creep, [0, 1], [txFrom, txTo]);

  const insetX = isVertical ? 48 : 88;
  const insetTop = isVertical ? 176 : 68;
  const insetBottom = isVertical ? 176 : 68;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: t.canvas,
        overflow: 'hidden',
      }}
    >
      {/* Clean 1px architectural drafting grid */}
      <div
        style={{
          position: 'absolute',
          inset: -72,
          backgroundImage: `
            linear-gradient(to right, ${t.gridLine} 1px, transparent 1px),
            linear-gradient(to bottom, ${t.gridLine} 1px, transparent 1px)
          `,
          backgroundSize: '64px 64px',
        }}
      />

      {/* Razor-sharp focal macro plane */}
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          padding: isVertical ? '184px 44px 184px' : '72px 84px',
          transform: camera3DTransform({
            perspective: 1400,
            tx,
            rx,
            ry,
            rz,
            scale,
          }),
        }}
      >
        {children}
      </AbsoluteFill>

      {/* Precision Viewfinder Frame & Clean Viewer Tag */}
      <div
        style={{
          position: 'absolute',
          top: insetTop,
          left: insetX,
          right: insetX,
          bottom: insetBottom,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: 24,
            height: 24,
            borderTop: `1.5px solid ${t.borderStrong}`,
            borderLeft: `1.5px solid ${t.borderStrong}`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            width: 24,
            height: 24,
            borderTop: `1.5px solid ${t.borderStrong}`,
            borderRight: `1.5px solid ${t.borderStrong}`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: 24,
            height: 24,
            borderBottom: `1.5px solid ${t.borderStrong}`,
            borderLeft: `1.5px solid ${t.borderStrong}`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            right: 0,
            width: 24,
            height: 24,
            borderBottom: `1.5px solid ${t.borderStrong}`,
            borderRight: `1.5px solid ${t.borderStrong}`,
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 14,
            left: 14,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '5px 12px',
            borderRadius: 9999,
            backgroundColor: t.surface,
            border: `1px solid ${t.borderStrong}`,
            fontFamily: FONT_MONO,
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: '0.08em',
            color: t.fg,
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: '9999px',
              backgroundColor: accentHex,
            }}
          />
          <span>{tag}</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
