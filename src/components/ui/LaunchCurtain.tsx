'use client';

import React, { useEffect, useState } from 'react';
import { SkillForgeLogo } from '@/components/ui/SkillForgeLogo';

const CURTAIN_SEEN_KEY = 'skillforge_curtain_seen_v1';

/**
 * Fast, restrained editorial opening curtain (inspired by flagship editorial sites).
 * Runs once per browser session on first landing, lifts smoothly to reveal the
 * full-viewport hero, and is skipped automatically when prefers-reduced-motion is set.
 */
export function LaunchCurtain() {
  const [phase, setPhase] = useState<'idle' | 'counting' | 'lifting' | 'done'>('idle');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setPhase('done');
      return;
    }

    try {
      if (window.sessionStorage.getItem(CURTAIN_SEEN_KEY) === '1') {
        setPhase('done');
        return;
      }
      window.sessionStorage.setItem(CURTAIN_SEEN_KEY, '1');
    } catch {
      // Proceed if storage is unavailable.
    }

    setPhase('counting');
    const start = performance.now();
    const duration = 520;
    let frame = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(Math.round(eased * 100));
      if (t < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setPhase('lifting');
      }
    };

    frame = requestAnimationFrame(tick);
    const doneTimer = window.setTimeout(() => setPhase('done'), 1150);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(doneTimer);
    };
  }, []);

  if (phase === 'idle' || phase === 'done') return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[120] flex flex-col justify-between bg-[var(--bg-canvas)] px-6 py-8 transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] sm:px-10 ${
        phase === 'lifting' ? '-translate-y-full pointer-events-none' : 'translate-y-0'
      }`}
    >
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2.5">
          <SkillForgeLogo size={26} />
          <span className="text-sm font-bold tracking-tight text-[var(--text-primary)]">
            Skill<span className="text-[var(--sf-action)]">Forge</span>
          </span>
        </div>
        <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
          UI · ITB · UGM · ITS · BINUS
        </span>
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
        <p className="max-w-[18ch] text-balance text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          Verified campus teams, built to ship.
        </p>
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-5xl font-semibold leading-none tracking-tighter tabular-nums text-[var(--text-primary)] sm:text-7xl">
            {String(progress).padStart(3, '0')}
          </span>
          <span className="font-mono text-xs text-[var(--sf-action)]">%</span>
        </div>
      </div>

      <div className="h-px w-full overflow-hidden bg-[var(--border-subtle)]">
        <div
          className="h-full bg-[var(--sf-action)] transition-[width] duration-75 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
