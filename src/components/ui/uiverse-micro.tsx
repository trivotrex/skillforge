'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

const MotionButton = motion.button as any;

export function LivePulseDot({
  tone = 'emerald',
  className = '',
}: {
  tone?: 'emerald' | 'amber';
  className?: string;
}) {
  const reduced = useReducedMotion();
  const color = tone === 'amber' ? 'bg-[var(--sf-gold)]' : 'bg-[var(--sf-emerald)]';
  return (
    <span className={`relative inline-flex h-2 w-2 shrink-0 ${className}`} aria-hidden="true">
      <span className={`absolute inset-0 rounded-full ${color} opacity-40 ${reduced ? '' : 'animate-ping'}`} />
      <span className={`relative inline-flex h-2 w-2 rounded-full ${color}`} />
    </span>
  );
}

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
      whileTap={reduced ? undefined : { scale: 0.96 }}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-[11px] font-semibold transition-colors ${
        selected
          ? 'border-[var(--sf-action)]/45 bg-[var(--sf-action)]/12 text-[var(--text-primary)]'
          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
      } ${className}`}
    >
      {selected && <Check className="h-3 w-3 text-[var(--sf-action)]" />}
      {children}
    </MotionButton>
  );
}
