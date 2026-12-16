'use client';

import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

const MotionButton = motion.button as any;
const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function LivePulseDot({
  tone = 'emerald',
  pulse = false,
  className = '',
}: {
  tone?: 'emerald' | 'amber';
  pulse?: boolean;
  className?: string;
}) {
  void pulse;
  const color = tone === 'amber' ? 'bg-[var(--sf-gold)]' : 'bg-[var(--sf-emerald)]';
  return (
    <span className={`relative inline-flex h-2 w-2 shrink-0 ${className}`} aria-hidden="true">
      <span className={`relative inline-flex h-2 w-2 rounded-full ${color}`} />
    </span>
  );
}

/**
 * SVG Stroke-Draw Checkmark (Reel 1 #7 & #20).
 * Draws the checkmark path smoothly instead of snapping into place.
 */
export function AnimatedCheckmark({
  className = 'h-3.5 w-3.5',
  strokeWidth = 2.25,
}: {
  className?: string;
  strokeWidth?: number;
}) {
  const reduced = useReducedMotion();
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <motion.path
        d="M3.25 8.5L6.5 11.75L12.75 4.5"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduced ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0.4 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.24, ease: EASE_OUT }}
      />
    </svg>
  );
}

/**
 * Icon Swap (Reel 1 #6).
 * Crossfades and gently scales between two icon states (e.g., Copy -> Check).
 */
export function IconSwap({
  active,
  idleIcon,
  activeIcon,
  className = 'inline-flex h-4 w-4 items-center justify-center',
}: {
  active: boolean;
  idleIcon: React.ReactNode;
  activeIcon: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <span className={`relative ${className}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={active ? 'active' : 'idle'}
          initial={reduced ? false : { opacity: 0, scale: 0.72 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reduced ? undefined : { opacity: 0, scale: 0.72 }}
          transition={{ duration: 0.14, ease: EASE_OUT }}
          className="inline-flex items-center justify-center"
        >
          {active ? activeIcon : idleIcon}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * Tactile Check Pill with SVG stroke-draw checkmark and 44px mobile touch target.
 */
export function TactileCheckPill({
  selected,
  onClick,
  children,
  className = '',
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <MotionButton
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      whileTap={reduced ? undefined : { scale: 0.97 }}
      className={`inline-flex min-h-[44px] sm:min-h-[36px] shrink-0 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors ${
        selected
          ? 'border-[var(--sf-action)]/45 bg-[var(--sf-action)]/12 text-[var(--text-primary)]'
          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
      } ${className}`}
    >
      {selected && (
        <AnimatedCheckmark className="h-3.5 w-3.5 shrink-0 text-[var(--sf-action)]" strokeWidth={2.4} />
      )}
      {children}
    </MotionButton>
  );
}
