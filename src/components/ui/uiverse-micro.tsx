'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

const MotionButton = motion.button as any;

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

export function TactileCheckPill({
  selected,
  onClick,
  children,
  variant = 'tab',
  className = '',
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
  variant?: 'tab' | 'toggle';
  className?: string;
}) {
  const reduced = useReducedMotion();

  if (variant === 'toggle') {
    return (
      <MotionButton
        type="button"
        onClick={onClick}
        aria-pressed={selected}
        whileTap={reduced ? undefined : { scale: 0.98 }}
        className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
          selected
            ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
        } ${className}`}
      >
        {selected && <Check className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />}
        {children}
      </MotionButton>
    );
  }

  return (
    <MotionButton
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      whileTap={reduced ? undefined : { scale: 0.98 }}
      className={`relative inline-flex h-9 shrink-0 items-center px-2.5 text-xs transition-colors ${
        selected
          ? 'font-semibold text-[var(--text-primary)] after:absolute after:inset-x-1 after:bottom-0 after:h-[2px] after:bg-[var(--sf-action)]'
          : 'font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]'
      } ${className}`}
    >
      {children}
    </MotionButton>
  );
}
