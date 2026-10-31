'use client';

import React from 'react';
import { useMotionPreference } from './MotionProvider';

interface MotionToggleProps {
  className?: string;
}

/**
 * Explicit motion control. Sits beside play/pause so reduced-motion is a
 * first-class on-page choice, not only an OS setting.
 */
export function MotionToggle({ className = '' }: MotionToggleProps) {
  const { reduced, toggle } = useMotionPreference();

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={reduced}
      title={reduced ? 'Motion is reduced. Switch to full motion.' : 'Reduce motion across this page.'}
      className={`inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 transition-transform duration-150 hover:bg-white/10 hover:text-white active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300 ${className}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${reduced ? 'bg-amber-400' : 'bg-emerald-400'}`}
      />
      Motion: {reduced ? 'Reduced' : 'Full'}
    </button>
  );
}
