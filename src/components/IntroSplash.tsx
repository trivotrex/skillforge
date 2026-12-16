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
import { m as motionBase } from 'motion/react';
import { usePathname } from 'next/navigation';
import { useMotionPreference } from '@/components/motion/MotionProvider';

const motion = motionBase as any;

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

const INTRO_SESSION_KEY = 'sf_intro_played_v1';
/** Assemble 300ms + dock 260ms = 560ms total (budget: 600ms). */
const INTRO_ASSEMBLE_MS = 300;
const INTRO_CURTAIN_S = 0.26;

export function IntroProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { explicitReduced } = useMotionPreference();
  // Start hidden so it never blocks first paint; only play on the home route once per session.
  const [phase, setPhase] = useState<IntroPhase>('done');

  useEffect(() => {
    if (explicitReduced || pathname !== '/') {
      setPhase('done');
      return;
    }
    try {
      if (window.sessionStorage.getItem(INTRO_SESSION_KEY) === '1') return;
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      return;
    }
    setPhase('assemble');
  }, [explicitReduced, pathname]);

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
    setDockTarget({ dx: 0, dy: -48, scale: 0.9 });
    setPhase('dock');
  }, [setPhase]);

  useEffect(() => {
    if (phase !== 'assemble') return;

    const dockTimer = window.setTimeout(() => {
      triggerDock();
    }, INTRO_ASSEMBLE_MS);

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
    }, 320);
    return () => window.clearTimeout(doneTimer);
  }, [phase, setPhase]);

  const isDocking = phase === 'dock';

  return (
    <div
      aria-hidden="true"
      data-sf-intro-splash={phase}
      onClick={() => {
        if (phase === 'assemble') triggerDock();
      }}
      className={`fixed inset-0 z-[220] select-none ${
        isDocking ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer'
      }`}
    >
      {/* Full-viewport contrasting curtain that visibly slides upward to reveal the site */}
      <motion.div
        data-sf-intro-curtain
        initial={{ y: '0%' }}
        animate={{ y: isDocking ? '-100%' : '0%' }}
        transition={{ duration: INTRO_CURTAIN_S, ease: EASE_CURTAIN }}
        onAnimationComplete={() => {
          if (isDocking) {
            setPhase('done');
          }
        }}
        className="absolute inset-0 overflow-hidden bg-[var(--bg-elevated)] shadow-[0_24px_72px_rgba(22,21,19,0.22)] will-change-transform"
      >
        {/* Subtle architectural grid so the upward motion is unmistakable */}
        <div
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            backgroundImage:
              'linear-gradient(to right, var(--border-subtle) 1px, transparent 1px), linear-gradient(to bottom, var(--border-subtle) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        {/* Crisp terracotta bottom hem */}
        <div className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--sf-action-bg)]/75" />
      </motion.div>

      {/* Centered lockup that assembles while covered, then glides & scales into the top-left navbar */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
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
          transition={{ duration: INTRO_CURTAIN_S, ease: EASE_EDITORIAL }}
          style={{ transformOrigin: 'center center' }}
          className="inline-flex items-center gap-4 will-change-transform"
        >
          {/* Animated 3-part SkillForge mark (2x native size for razor-sharp downscaling) */}
          <svg
            width={52}
            height={52}
            viewBox="0 0 32 32"
            fill="none"
            className="shrink-0 overflow-visible"
          >
            {/* Subtle forge ring pulse when the keystone locks */}
            <motion.circle
              cx="16"
              cy="16"
              r="10"
              stroke="var(--sf-action)"
              strokeWidth="1.2"
              fill="none"
              style={{ transformOrigin: '16px 16px' }}
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: [0, 0.55, 0], scale: [0.4, 1.45, 1.7] }}
              transition={{ duration: 0.22, delay: 0.05, ease: EASE_EDITORIAL }}
            />
            {/* Top-left bracket */}
            <motion.path
              d="M6 4H18A1 1 0 0 1 19 5V9A1 1 0 0 1 18 10H11.5A1.5 1.5 0 0 0 10 11.5V18A1 1 0 0 1 9 19H5A1 1 0 0 1 4 18V6A2 2 0 0 1 6 4Z"
              fill="var(--text-primary)"
              initial={{ opacity: 0, x: -7, y: -7 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              transition={{ duration: 0.16, ease: EASE_EDITORIAL }}
            />
            {/* Bottom-right bracket */}
            <motion.path
              d="M26 28H14A1 1 0 0 1 13 27V23A1 1 0 0 1 14 22H20.5A1.5 1.5 0 0 0 22 20.5V14A1 1 0 0 1 23 13H27A1 1 0 0 1 28 14V26A2 2 0 0 1 26 28Z"
              fill="var(--text-primary)"
              initial={{ opacity: 0, x: 7, y: 7 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              transition={{ duration: 0.16, delay: 0.03, ease: EASE_EDITORIAL }}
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
              initial={{ opacity: 0, scale: 0.2 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.16, delay: 0.09, ease: EASE_EDITORIAL }}
            />
          </svg>

          {/* Wordmark revealing cleanly beside the mark */}
          <span className="overflow-hidden">
            <motion.span
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.16, delay: 0.1, ease: EASE_EDITORIAL }}
              className="block text-[32px] font-semibold leading-tight tracking-[-0.02em] text-[var(--text-primary)]"
            >
              Skill<span className="text-[var(--sf-action)]">Forge</span>
            </motion.span>
          </span>
        </motion.div>

        {/* Quiet progress rule that draws during assembly and fades out on lift */}
        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: isDocking ? 0 : 1 }}
          transition={{ duration: 0.2, ease: EASE_EDITORIAL }}
          className="mt-5 h-[2px] w-28 overflow-hidden rounded-full bg-[var(--border-subtle)]"
        >
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.28, delay: 0.04, ease: EASE_EDITORIAL }}
            style={{ transformOrigin: 'left center' }}
            className="h-full w-full bg-[var(--sf-action-bg)]"
          />
        </motion.div>
      </div>
    </div>
  );
}
