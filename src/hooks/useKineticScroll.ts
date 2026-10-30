'use client';

import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

export type KineticDirection = 'up' | 'down' | 'idle';

export interface KineticFrame {
  progress: number;
  rawProgress: number;
  velocity: number;
  direction: KineticDirection;
  isPinned: boolean;
}

interface UseKineticScrollOptions {
  containerRef?: RefObject<HTMLElement | null>;
  stickyRef?: RefObject<HTMLElement | null>;
  onFrame?: (frame: KineticFrame) => void;
}

interface KineticScrollState {
  scrollProgress: number;
  velocity: number;
  direction: KineticDirection;
  isPinned: boolean;
}

const INITIAL_STATE: KineticScrollState = {
  scrollProgress: 0,
  velocity: 0,
  direction: 'idle',
  isPinned: false,
};

/**
 * Tracks document progress by default. Pass a containerRef (and stickyRef for
 * the pinned viewport) to scope progress to one section without intercepting
 * native wheel or touch scrolling.
 */
export function useKineticScroll(options?: UseKineticScrollOptions) {
  const [state, setState] = useState<KineticScrollState>(INITIAL_STATE);
  const onFrameRef = useRef(options?.onFrame);

  const containerRef = options?.containerRef;
  const stickyRef = options?.stickyRef;

  useEffect(() => {
    onFrameRef.current = options?.onFrame;
  }, [options?.onFrame]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = 0;
    let lastPublishedAt = 0;
    let lastRawProgress = 0;
    let lastPublishedProgress = 0;
    let lastPublishedVelocity = 0;
    let lastPublishedPinned = false;
    let targetProgress = 0;
    let currentProgress = 0;
    let velocity = 0;
    let direction: KineticDirection = 'idle';
    let forcePublish = true;
    let hasInitialMeasurement = false;

    const getFrameTarget = () => {
      const track = containerRef?.current;
      if (track) {
        const rect = track.getBoundingClientRect();
        const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
        const range = Math.max(1, rect.height - viewportHeight);
        const rawProgress = Math.min(1, Math.max(0, -rect.top / range));
        return {
          rawProgress,
          range,
          isPinned: rect.top <= 0 && rect.bottom >= viewportHeight,
        };
      }

      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      return {
        rawProgress: Math.min(1, Math.max(0, window.scrollY / maxScroll)),
        range: maxScroll,
        isPinned: false,
      };
    };

    const tick = (time: number) => {
      const dt = lastTime ? Math.min(50, Math.max(1, time - lastTime)) : 16;
      lastTime = time;

      const measured = getFrameTarget();
      targetProgress = measured.rawProgress;
      if (!hasInitialMeasurement) {
        lastRawProgress = targetProgress;
        currentProgress = targetProgress;
        hasInitialMeasurement = true;
      }
      const rawDelta = targetProgress - lastRawProgress;
      if (Math.abs(rawDelta) > 0.00002) {
        direction = rawDelta > 0 ? 'down' : 'up';
      }

      const instantaneousVelocity = (rawDelta * measured.range) / dt;
      velocity = velocity * 0.64 + instantaneousVelocity * 0.36;
      lastRawProgress = targetProgress;

      // Time-based exponential interpolation stays smooth across refresh rates.
      const blend = 1 - Math.exp(-dt / 82);
      currentProgress += (targetProgress - currentProgress) * blend;
      if (Math.abs(targetProgress - currentProgress) < 0.00035) {
        currentProgress = targetProgress;
        velocity *= 0.55;
      }

      const isPinned = measured.isPinned;
      const frame: KineticFrame = {
        progress: currentProgress,
        rawProgress: targetProgress,
        velocity,
        direction,
        isPinned,
      };
      onFrameRef.current?.(frame);

      const stateChanged =
        forcePublish ||
        Math.abs(currentProgress - lastPublishedProgress) > 0.006 ||
        Math.abs(velocity - lastPublishedVelocity) > 0.12 ||
        isPinned !== lastPublishedPinned;
      if (stateChanged && time - lastPublishedAt >= 72) {
        setState({
          scrollProgress: currentProgress,
          velocity,
          direction,
          isPinned,
        });
        lastPublishedProgress = currentProgress;
        lastPublishedVelocity = velocity;
        lastPublishedPinned = isPinned;
        lastPublishedAt = time;
        forcePublish = false;
      }

      const shouldContinue =
        Math.abs(targetProgress - currentProgress) > 0.00035 ||
        Math.abs(velocity) > 0.025;
      if (shouldContinue) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        direction = 'idle';
        if (
          forcePublish ||
          Math.abs(currentProgress - lastPublishedProgress) > 0.0001 ||
          Math.abs(velocity - lastPublishedVelocity) > 0.025 ||
          isPinned !== lastPublishedPinned
        ) {
          setState({
            scrollProgress: currentProgress,
            velocity: 0,
            direction,
            isPinned,
          });
          lastPublishedProgress = currentProgress;
          lastPublishedVelocity = 0;
          lastPublishedPinned = isPinned;
          lastPublishedAt = time;
          forcePublish = false;
        }
        rafId = 0;
      }
    };

    const schedule = () => {
      forcePublish = true;
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    const resizeObserver = containerRef?.current && typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(schedule)
      : null;
    if (containerRef?.current) resizeObserver?.observe(containerRef.current);
    if (stickyRef?.current) resizeObserver?.observe(stickyRef.current);

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    schedule();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [containerRef, stickyRef]);

  return state;
}
