import React from 'react';
import { AbsoluteFill, interpolate } from 'remotion';
import { ECLIPSE_EASE, nonLinearInterpolate } from '../lib/motion';
import { ECLIPSE_DURATION_FRAMES, ECLIPSE_TRIGGER_FRAME } from '../lib/rhythm';

interface EclipseOrigin {
  x: number;
  y: number;
}

/**
 * Computes the expanding circular `clip-path` replicating SkillForge's
 * `runAnimatedThemeToggle` ("Forge Eclipse") during frames 1512 -> 1551.
 */
export function getForgeEclipseClipPath(
  globalFrame: number,
  origin: EclipseOrigin,
  width: number,
  height: number
): string | undefined {
  if (globalFrame < ECLIPSE_TRIGGER_FRAME) {
    return 'circle(0px at 0px 0px)';
  }
  const endFrame = ECLIPSE_TRIGGER_FRAME + ECLIPSE_DURATION_FRAMES;
  if (globalFrame >= endFrame) {
    return undefined;
  }

  const maxRadius = Math.hypot(
    Math.max(origin.x, width - origin.x),
    Math.max(origin.y, height - origin.y)
  );
  const progress = nonLinearInterpolate(
    globalFrame,
    [ECLIPSE_TRIGGER_FRAME, endFrame],
    [0, 1],
    ECLIPSE_EASE
  );
  const radius = Math.round(progress * maxRadius);
  return `circle(${radius}px at ${origin.x}px ${origin.y}px)`;
}

/**
 * Renders the exact glowing coral Forge Eclipse shockwave ring radiating
 * outward from the Moon theme toggle click (`themeTransition.ts` parity).
 */
export const ForgeEclipseOverlay: React.FC<{
  globalFrame: number;
  origin: EclipseOrigin;
  width: number;
  height: number;
}> = ({ globalFrame, origin, width, height }) => {
  const endFrame = ECLIPSE_TRIGGER_FRAME + ECLIPSE_DURATION_FRAMES;
  if (globalFrame < ECLIPSE_TRIGGER_FRAME || globalFrame > endFrame) {
    return null;
  }

  const maxRadius = Math.hypot(
    Math.max(origin.x, width - origin.x),
    Math.max(origin.y, height - origin.y)
  );
  const progress = nonLinearInterpolate(
    globalFrame,
    [ECLIPSE_TRIGGER_FRAME, endFrame],
    [0, 1],
    ECLIPSE_EASE
  );

  const diameter = progress * maxRadius * 2;
  const opacity = interpolate(progress, [0, 0.15, 1], [0.95, 0.85, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 96, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: origin.x,
          top: origin.y,
          width: diameter,
          height: diameter,
          borderRadius: '9999px',
          border: '3px solid rgba(255, 94, 58, 0.82)',
          boxShadow:
            '0 0 32px rgba(255, 94, 58, 0.38), inset 0 0 22px rgba(255, 94, 58, 0.25)',
          transform: 'translate(-50%, -50%)',
          opacity,
        }}
      />
    </AbsoluteFill>
  );
};
