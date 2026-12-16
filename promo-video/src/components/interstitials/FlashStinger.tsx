import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { THEME_PALETTES, ThemeMode } from '../../data/promoContent';
import { FONT_DISPLAY, FONT_MONO } from '../../lib/fonts';
import {
  ECLIPSE_EASE,
  SLAM_SPRING,
  camera3DTransform,
  jazzSpring,
  nonLinearInterpolate,
} from '../../lib/motion';

interface FlashStingerProps {
  text: string;
  eyebrow?: string;
  theme: ThemeMode;
  accent?: 'coral' | 'crimson';
  isVertical: boolean;
  /** Number of initial frames to invert contrast before snapping to base canvas. */
  invertFrames?: number;
  duration?: number;
  localFrame?: number;
}

/**
 * High-contrast 12–24 frame kinetic typography smash-cut using only
 * SkillForge website tokens (obsidian/paper ink + orange/crimson red).
 */
export const FlashStinger: React.FC<FlashStingerProps> = ({
  text,
  eyebrow,
  theme,
  accent = 'coral',
  isVertical,
  invertFrames = 6,
  duration = 18,
  localFrame,
}) => {
  const ctxFrame = useCurrentFrame();
  const frame = localFrame ?? ctxFrame;
  const t = THEME_PALETTES[theme];

  const isInverted = frame < invertFrames;
  const accentHex = accent === 'crimson' ? t.crimson : t.accent;

  const bg = isInverted ? (accent === 'crimson' ? t.crimson : t.fg) : t.canvas;
  const ink = isInverted ? (accent === 'crimson' ? '#ffffff' : t.canvas) : t.fg;
  const subInk = isInverted ? ink : accentHex;
  const ruleColor = isInverted ? ink : accentHex;

  const slam = jazzSpring(frame, 0, SLAM_SPRING);
  const creep = nonLinearInterpolate(
    frame,
    [0, Math.max(1, duration)],
    [1.0, 1.04],
    ECLIPSE_EASE
  );
  const wordScale = interpolate(slam, [0, 1], [1.14, 1]) * creep;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bg,
        justifyContent: 'center',
        alignItems: 'center',
        padding: isVertical ? '160px 48px 180px' : '64px 96px',
        overflow: 'hidden',
        zIndex: 80,
      }}
    >
      {/* Structural 1px registration lines respecting 9:16 safe zones */}
      <div
        style={{
          position: 'absolute',
          top: isVertical ? 116 : 40,
          left: isVertical ? 48 : 64,
          right: isVertical ? 48 : 64,
          height: 1,
          backgroundColor: isInverted ? 'rgba(255,255,255,0.24)' : t.borderStrong,
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: isVertical ? 168 : 40,
          left: isVertical ? 48 : 64,
          right: isVertical ? 48 : 64,
          height: 1,
          backgroundColor: isInverted ? 'rgba(255,255,255,0.24)' : t.borderStrong,
        }}
      />

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: isVertical ? 20 : 16,
          maxWidth: isVertical ? 960 : 1580,
          transform: camera3DTransform({
            perspective: 1400,
            scale: wordScale,
          }),
        }}
      >
        {eyebrow && (
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: isVertical ? 18 : 15,
              fontWeight: 700,
              letterSpacing: '0.14em',
              color: subInk,
              textTransform: 'uppercase',
            }}
          >
            {eyebrow}
          </div>
        )}

        <div
          style={{
            fontFamily: FONT_DISPLAY,
            fontSize: isVertical ? 104 : 138,
            fontWeight: 900,
            lineHeight: 0.92,
            letterSpacing: '-0.045em',
            color: ink,
          }}
        >
          {text}
        </div>

        <div
          style={{
            width: isVertical ? 140 : 180,
            height: 3,
            backgroundColor: ruleColor,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
