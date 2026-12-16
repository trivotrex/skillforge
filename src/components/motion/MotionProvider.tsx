'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { LazyMotion, domAnimation } from 'motion/react';

type MotionChoice = 'full' | 'reduced';

interface MotionContextValue {
  /** Effective preference: explicit user choice wins over the system setting. */
  reduced: boolean;
  /** True only when the user explicitly disabled motion inside SkillForge. */
  explicitReduced: boolean;
  systemReduced: boolean;
  choice: MotionChoice;
  toggle: () => void;
}

const MotionContext = createContext<MotionContextValue | undefined>(undefined);
const STORAGE_KEY = 'skillforge_motion_preference';

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const [systemReduced, setSystemReduced] = useState(false);
  const [choice, setChoice] = useState<MotionChoice>('full');
  const [explicitReduced, setExplicitReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncSystem = () => {
      setSystemReduced(query.matches);
    };
    syncSystem();

    let stored: MotionChoice | null = null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw === 'full' || raw === 'reduced') stored = raw;
    } catch {
      // Ignore unavailable storage.
    }
    setExplicitReduced(stored === 'reduced');
    setChoice(stored ?? (query.matches ? 'reduced' : 'full'));

    const onChange = () => {
      syncSystem();
      // Only follow the system when the visitor has not made an explicit choice.
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw !== 'full' && raw !== 'reduced') {
          setChoice(query.matches ? 'reduced' : 'full');
        }
      } catch {
        setChoice(query.matches ? 'reduced' : 'full');
      }
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const toggle = useCallback(() => {
    setChoice((current) => {
      const next: MotionChoice = current === 'reduced' ? 'full' : 'reduced';
      setExplicitReduced(next === 'reduced');
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage failures; the in-memory choice still applies.
      }
      return next;
    });
  }, []);

  const value: MotionContextValue = {
    reduced: choice === 'reduced',
    explicitReduced,
    systemReduced,
    choice,
    toggle,
  };

  return (
    <MotionContext.Provider value={value}>
      <LazyMotion features={domAnimation}>{children}</LazyMotion>
    </MotionContext.Provider>
  );
}

export function useMotionPreference(): MotionContextValue {
  const context = useContext(MotionContext);
  if (!context) {
    throw new Error('useMotionPreference must be used within a MotionProvider');
  }
  return context;
}
