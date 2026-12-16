import { Easing, interpolate, spring, type SpringConfig } from 'remotion';
import { FPS } from './rhythm';

/**
 * Snappy bebop jazz spring for arpeggio chips, cards, and UI snaps.
 */
export const JAZZ_SPRING: Partial<SpringConfig> = {
  damping: 16,
  stiffness: 260,
  mass: 0.6,
};

/**
 * Rock-solid anchor spring with zero overshoot jitter for readable headlines.
 */
export const ANCHOR_SPRING: Partial<SpringConfig> = {
  damping: 22,
  stiffness: 230,
  mass: 0.72,
};

/**
 * Heavy impact spring for brand slams and macro recap cards.
 */
export const SLAM_SPRING: Partial<SpringConfig> = {
  damping: 15,
  stiffness: 280,
  mass: 0.78,
};

/**
 * Fast arrival easing smoothly into a gentle float.
 */
export const FAST_TO_GLIDE = Easing.bezier(0.16, 1, 0.3, 1);

/**
 * Smooth slow start -> blistering fast middle -> silky settle.
 */
export const GLIDE_IN_OUT = Easing.bezier(0.76, 0, 0.24, 1);

/**
 * Gliding drift accelerating smoothly slow-to-fast into exit.
 */
export const SLOW_TO_FAST = Easing.bezier(0.65, 0, 0.92, 0.35);

/**
 * Exact Forge Eclipse easing from SkillForge website (`themeTransition.ts`).
 */
export const ECLIPSE_EASE = Easing.bezier(0.22, 1, 0.36, 1);

export const WHIP_EASE = FAST_TO_GLIDE;
export const EXIT_WHIP_EASE = SLOW_TO_FAST;
export const PHRASE_EASE = ECLIPSE_EASE;

export function jazzSpring(
  frame: number,
  delayFrames = 0,
  config: Partial<SpringConfig> = JAZZ_SPRING
): number {
  return spring({
    frame: Math.max(0, frame - delayFrames),
    fps: FPS,
    config,
  });
}

export function nonLinearInterpolate(
  frame: number,
  inputRange: [number, number],
  outputRange: [number, number],
  easing = FAST_TO_GLIDE
): number {
  return interpolate(frame, inputRange, outputRange, {
    easing,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
}

export interface GlideCurveOptions {
  enterFrames?: number;
  exitFrames?: number;
  enterX?: number;
  driftX?: number;
  exitX?: number;
}

/**
 * Produces a continuous 3-phase velocity glide:
 * fast arrival -> silky slow-motion hold drift -> slow-to-fast acceleration out.
 */
export function glideCurve(
  frame: number,
  duration: number,
  {
    enterFrames = 26,
    exitFrames = 24,
    enterX = 280,
    driftX = -22,
    exitX = -320,
  }: GlideCurveOptions = {}
): number {
  const safeEnter = Math.min(enterFrames, Math.floor(duration * 0.4));
  const exitStart = Math.max(safeEnter + 1, duration - exitFrames);

  if (frame <= safeEnter) {
    return nonLinearInterpolate(frame, [0, safeEnter], [enterX, 0], FAST_TO_GLIDE);
  }
  if (frame <= exitStart) {
    return nonLinearInterpolate(frame, [safeEnter, exitStart], [0, driftX], ECLIPSE_EASE);
  }
  return nonLinearInterpolate(
    frame,
    [exitStart, duration],
    [driftX, driftX + exitX],
    SLOW_TO_FAST
  );
}

export interface Camera3DOptions {
  perspective?: number;
  tx?: number;
  ty?: number;
  tz?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  scale?: number;
}

export function camera3DTransform({
  perspective = 1400,
  tx = 0,
  ty = 0,
  tz = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  scale = 1,
}: Camera3DOptions): string {
  return `perspective(${perspective}px) translate3d(${tx}px, ${ty}px, ${tz}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${scale})`;
}
