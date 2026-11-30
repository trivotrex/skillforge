'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { motion } from 'motion/react';
import { useMotionPreference } from '@/components/motion/MotionProvider';

type IntroPhase = 'assemble' | 'dock' | 'done';

interface DockTarget {
  dx: number;
  dy: number;
  scale: number;
}

interface IntroContextValue {
  /** True while the intro splash is covering or docking into the navbar logo. */
  introActive: boolean;
  /** Skip the intro immediately if needed. */
  skipIntro: () => void;
}

const IntroContext = createContext<IntroContextValue>({
  introActive: false,
  skipIntro: () => undefined,
});

export function useIntroState() {
  return useContext(IntroContext);
}

const EASE_EDITORIAL: [number, number, number, number] = [0.22, 1, 0.36, 1];
const EASE_CURTAIN: [number, number, number, number] = [0.76, 0, 0.24, 1];

export function IntroProvider({ children }: { children: React.ReactNode }) {
  const { reduced } = useMotionPreference();
  const [phase, setPhase] = useState<IntroPhase>('assemble');

  useEffect(() => {
    if (reduced) {
      setPhase('done');
    }
  }, [reduced]);

  const skipIntro = useCallback(() => {
    setPhase('done');
  }, []);

  const value = useMemo(
    () => ({
      introActive: phase !== 'done',
      skipIntro,
    }),
    [phase, skipIntro]
  );

  return (
    <IntroContext.Provider value={value}>
      {children}
      {phase !== 'done' && (
        <SiteIntroSplash phase={phase} setPhase={setPhase} />
      )}
    </IntroContext.Provider>
  );
}

function SiteIntroSplash({
  phase,
  setPhase,
}: {
  phase: IntroPhase;
  setPhase: React.Dispatch<React.SetStateAction<IntroPhase>>;
}) {
  const lockupRef = useRef<HTMLDivElement>(null);
  const [dockTarget, setDockTarget] = useState<DockTarget | null>(null);

  const triggerDock = useCallback(() => {
    const lockupEl = lockupRef.current;
    const targetEl = document.querySelector<HTMLElement>('[data-sf-navbar-logo]');
    if (lockupEl && targetEl) {
      const from = lockupEl.getBoundingClientRect();
      const to = targetEl.getBoundingClientRect();
      if (from.width > 0 && to.width > 0) {
        const fromCx = from.left + from.width / 2;
        const fromCy = from.top + from.height / 2;
        const toCx = to.left + to.width / 2;
        const toCy = to.top + to.height / 2;
        setDockTarget({
          dx: toCx - fromCx,
          dy: toCy - fromCy,
          scale: to.width / from.width,
        });
        setPhase('dock');
        return;
      }
    }
    // Fallback if navbar logo isn't present on a minimal route: slide up cleanly.
    setDockTarget({ dx: 0, dy: -40, scale: 0.92 });
    setPhase('dock');
  }, [setPhase]);

  useEffect(() => {
    if (phase !== 'assemble') return;

    const dockTimer = window.setTimeout(() => {
      triggerDock();
    }, 740);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        window.clearTimeout(dockTimer);
        setPhase('done');
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(dockTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [phase, setPhase, triggerDock]);

  useEffect(() => {
    if (phase !== 'dock') return;
    // Safety fallback in case animation callback doesn't fire (e.g. background tab).
    const doneTimer = window.setTimeout(() => {
      setPhase('done');
    }, 820);
    return () => window.clearTimeout(doneTimer);
  }, [phase, setPhase]);

  const isDocking = phase === 'dock';

  return (
    <div
      aria-hidden="true"
      onClick={() => {
        if (phase === 'assemble') triggerDock();
      }}
      className={`fixed inset-0 z-[220] select-none ${
        isDocking ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer'
      }`}
    >
      {/* Full-viewport cover that slides up to reveal the page */}
      <motion.div
        initial={{ y: '0%' }}
        animate={{ y: isDocking ? '-100%' : '0%' }}
        transition={{ duration: 0.68, ease: EASE_CURTAIN }}
        className="absolute inset-0 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
      />

      {/* Centered lockup that assembles, then docks into the top-left navbar */}
      <div className="absolute inset-0 flex items-center justify-center">
        <motion.div
          ref={lockupRef}
          initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
          animate={
            isDocking && dockTarget
              ? {
                  x: dockTarget.dx,
                  y: dockTarget.dy,
                  scale: dockTarget.scale,
                  opacity: 1,
                }
              : { x: 0, y: 0, scale: 1, opacity: 1 }
          }
          transition={{ duration: 0.66, ease: EASE_EDITORIAL }}
          onAnimationComplete={() => {
            if (isDocking) {
              setPhase('done');
            }
          }}
          style={{ transformOrigin: 'center center' }}
          className="inline-flex items-center gap-4 will-change-transform"
        >
          {/* Animated 3-part SkillForge mark (2x native size for crisp downscaling) */}
          <svg
            width={52}
            height={52}
            viewBox="0 0 32 32"
            fill="none"
            className="shrink-0 overflow-visible"
          >
            {/* Top-left bracket */}
            <motion.path
              d="M6 4H18A1 1 0 0 1 19 5V9A1 1 0 0 1 18 10H11.5A1.5 1.5 0 0 0 10 11.5V18A1 1 0 0 1 9 19H5A1 1 0 0 1 4 18V6A2 2 0 0 1 6 4Z"
              fill="var(--text-primary)"
              initial={{ opacity: 0, x: -6, y: -6 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              transition={{ duration: 0.36, ease: EASE_EDITORIAL }}
            />
            {/* Bottom-right bracket */}
            <motion.path
              d="M26 28H14A1 1 0 0 1 13 27V23A1 1 0 0 1 14 22H20.5A1.5 1.5 0 0 0 22 20.5V14A1 1 0 0 1 23 13H27A1 1 0 0 1 28 14V26A2 2 0 0 1 26 28Z"
              fill="var(--text-primary)"
              initial={{ opacity: 0, x: 6, y: 6 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              transition={{ duration: 0.36, delay: 0.06, ease: EASE_EDITORIAL }}
            />
            {/* Terracotta keystone */}
            <motion.rect
              x="13"
              y="13"
              width="6"
              height="6"
              rx="1.5"
              fill="var(--sf-action)"
              style={{ transformOrigin: '16px 16px' }}
              initial={{ opacity: 0, scale: 0.25 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.32, delay: 0.2, ease: EASE_EDITORIAL }}
            />
          </svg>

          {/* Wordmark revealing cleanly beside the mark */}
          <span className="overflow-hidden">
            <motion.span
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.36, delay: 0.24, ease: EASE_EDITORIAL }}
              className="block text-[32px] font-semibold leading-tight tracking-[-0.02em] text-[var(--text-primary)]"
            >
              Skill<span className="text-[var(--sf-action)]">Forge</span>
            </motion.span>
          </span>
        </motion.div>
      </div>
    </div>
  );
}
