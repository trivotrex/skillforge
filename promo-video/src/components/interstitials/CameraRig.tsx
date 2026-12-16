import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import {
  ECLIPSE_EASE,
  FAST_TO_GLIDE,
  SLOW_TO_FAST,
  camera3DTransform,
  nonLinearInterpolate,
} from '../../lib/motion';

export type WhipDirection = 'none' | 'left' | 'right' | 'up' | 'down' | 'zoom';

interface CameraRigProps {
  /** Frame relative to this shot's sequence; defaults to `useCurrentFrame()`. */
  shotFrame?: number;
  /** Total frames of this shot (for exit whip & continuous dolly drift). */
  duration: number;
  dollyFrom?: number;
  dollyTo?: number;
  dutchFromDeg?: number;
  dutchToDeg?: number;
  rx?: number;
  ry?: number;
  enterWhip?: WhipDirection;
  enterFrames?: number;
  exitWhip?: WhipDirection;
  exitFrames?: number;
  txDrift?: number;
  tyDrift?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

/**
 * Cinematographic camera rig replacing static holds and cartoonish card bounces.
 * Combines continuous slow dolly drift (`1.0 -> 1.06`), Dutch-angle settles,
 * and brief 4–8 frame directional whip-pan smears with non-linear curves.
 */
export const CameraRig: React.FC<CameraRigProps> = ({
  shotFrame,
  duration,
  dollyFrom = 1,
  dollyTo = 1.05,
  dutchFromDeg = 0,
  dutchToDeg = 0,
  rx = 0,
  ry = 0,
  enterWhip = 'none',
  enterFrames = 10,
  exitWhip = 'none',
  exitFrames = 10,
  txDrift = 0,
  tyDrift = 0,
  style,
  children,
}) => {
  const ctxFrame = useCurrentFrame();
  const frame = shotFrame ?? ctxFrame;

  const progress = nonLinearInterpolate(
    frame,
    [0, Math.max(1, duration)],
    [0, 1],
    ECLIPSE_EASE
  );

  let tx = interpolate(progress, [0, 1], [0, txDrift]);
  let ty = interpolate(progress, [0, 1], [0, tyDrift]);
  let scale = interpolate(progress, [0, 1], [dollyFrom, dollyTo]);
  const rz = interpolate(progress, [0, 1], [dutchFromDeg, dutchToDeg]);
  let rotY = ry;
  let rotX = rx;
  let blurPx = 0;
  let opacity = 1;

  if (enterWhip !== 'none' && frame < enterFrames) {
    const enterT = nonLinearInterpolate(
      frame,
      [0, Math.max(1, enterFrames)],
      [0, 1],
      FAST_TO_GLIDE
    );
    const inv = 1 - enterT;
    if (enterWhip === 'left') {
      tx += inv * 380;
      rotY += inv * -10;
    } else if (enterWhip === 'right') {
      tx += inv * -380;
      rotY += inv * 10;
    } else if (enterWhip === 'up') {
      ty += inv * 240;
      rotX += inv * 8;
    } else if (enterWhip === 'down') {
      ty += inv * -240;
      rotX += inv * -8;
    } else if (enterWhip === 'zoom') {
      scale *= interpolate(enterT, [0, 1], [0.78, 1]);
    }
    blurPx = Math.max(blurPx, inv * 3.2);
    opacity = Math.min(opacity, interpolate(enterT, [0, 0.25, 1], [0.15, 1, 1]));
  }

  const exitStart = Math.max(enterFrames, duration - exitFrames);
  if (exitWhip !== 'none' && frame > exitStart) {
    const exitT = nonLinearInterpolate(
      frame,
      [exitStart, Math.max(exitStart + 1, duration)],
      [0, 1],
      SLOW_TO_FAST
    );
    if (exitWhip === 'left') {
      tx += exitT * -420;
      rotY += exitT * 10;
    } else if (exitWhip === 'right') {
      tx += exitT * 420;
      rotY += exitT * -10;
    } else if (exitWhip === 'up') {
      ty += exitT * -260;
      rotX += exitT * -8;
    } else if (exitWhip === 'down') {
      ty += exitT * 260;
      rotX += exitT * 8;
    } else if (exitWhip === 'zoom') {
      scale *= interpolate(exitT, [0, 1], [1, 1.35]);
    }
    blurPx = Math.max(blurPx, exitT * 3.6);
    opacity = Math.min(opacity, interpolate(exitT, [0, 0.78, 1], [1, 0.55, 0]));
  }

  return (
    <AbsoluteFill
      style={{
        transform: camera3DTransform({
          perspective: 1400,
          tx,
          ty,
          rx: rotX,
          ry: rotY,
          rz,
          scale,
        }),
        filter: blurPx > 0.15 ? `blur(${blurPx.toFixed(2)}px)` : undefined,
        opacity,
        transformOrigin: '50% 50%',
        ...style,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
