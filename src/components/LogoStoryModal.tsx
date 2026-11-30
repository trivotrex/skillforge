'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight, Hammer, Layers, RotateCcw, X } from 'lucide-react';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { useLanguage } from '@/context/LanguageContext';
import { useMotionPreference } from '@/components/motion/MotionProvider';

export interface LogoOriginRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface LogoStoryModalProps {
  open: boolean;
  originRect: LogoOriginRect | null;
  onClose: () => void;
}

type LogoPartId = 'upper' | 'lower' | 'keystone';

const EASE_EDITORIAL: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SPRING_TACTILE = { type: 'spring' as const, stiffness: 360, damping: 26, mass: 0.85 };
const PART_ORDER: LogoPartId[] = ['upper', 'lower', 'keystone'];

export function LogoStoryModal({ open, originRect, onClose }: LogoStoryModalProps) {
  const { language } = useLanguage();
  const { reduced } = useMotionPreference();
  const isId = language === 'id';

  const dialogRef = useRef<HTMLDivElement>(null);
  const strikeTimerRef = useRef<number | null>(null);

  const [selectedPart, setSelectedPart] = useState<LogoPartId | null>(null);
  const [hoveredPart, setHoveredPart] = useState<LogoPartId | null>(null);
  const [exploded, setExploded] = useState(false);
  const [replayTick, setReplayTick] = useState(0);
  const [strikeTick, setStrikeTick] = useState(0);
  const [isStriking, setIsStriking] = useState(false);

  const activePart = hoveredPart ?? selectedPart;

  useEffect(() => {
    if (!open) return;
    setSelectedPart(null);
    setHoveredPart(null);
    setExploded(false);
    setStrikeTick(0);
    setIsStriking(false);
    setReplayTick((prev) => prev + 1);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    const focusTimer = window.setTimeout(() => {
      dialogRef.current?.focus();
    }, 60);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(focusTimer);
      if (strikeTimerRef.current !== null) {
        window.clearTimeout(strikeTimerRef.current);
      }
    };
  }, [open, onClose]);

  const triggerForgeStrike = useCallback(() => {
    setExploded(false);
    setStrikeTick((prev) => prev + 1);
    if (reduced) return;
    setIsStriking(true);
    if (strikeTimerRef.current !== null) {
      window.clearTimeout(strikeTimerRef.current);
    }
    strikeTimerRef.current = window.setTimeout(() => {
      setIsStriking(false);
      strikeTimerRef.current = null;
    }, 240);
  }, [reduced]);

  const cycleNextPart = useCallback(() => {
    setSelectedPart((current) => {
      if (current === null) return PART_ORDER[0];
      const idx = PART_ORDER.indexOf(current);
      return PART_ORDER[(idx + 1) % PART_ORDER.length];
    });
  }, []);

  const popOffset = useMemo(() => {
    if (!originRect || typeof window === 'undefined' || reduced) {
      return { x: 0, y: 12, scale: 0.96 };
    }
    const targetCx = window.innerWidth / 2;
    const targetCy = window.innerHeight / 2;
    const originCx = originRect.left + originRect.width / 2;
    const originCy = originRect.top + originRect.height / 2;
    return {
      x: originCx - targetCx,
      y: originCy - targetCy,
      scale: 0.28,
    };
  }, [originRect, reduced]);

  const parts = useMemo(
    () =>
      isId
        ? [
            {
              id: 'upper' as LogoPartId,
              index: '01',
              shortTitle: 'Siku kiri atas',
              role: 'Talenta mahasiswa',
              body: 'Mahasiswa terverifikasi kampus yang membawa keahlian spesifik untuk mulai membangun bersama.',
              detail:
                'Sudut siku terbuka ke kanan bawah — melambangkan mahasiswa yang melangkah maju membuka ruang kolaborasi lintas jurusan.',
              swatch: 'var(--text-primary)',
            },
            {
              id: 'lower' as LogoPartId,
              index: '02',
              shortTitle: 'Siku kanan bawah',
              role: 'Proyek & peran terbuka',
              body: 'Hackathon, riset tugas akhir, dan inisiatif kampus yang membutuhkan rekan satu tim yang tepat.',
              detail:
                'Cerminan simetris dari siku atas — menandakan proyek nyata yang siap menyambut rekan dengan keahlian yang cocok.',
              swatch: 'var(--text-primary)',
            },
            {
              id: 'keystone' as LogoPartId,
              index: '03',
              shortTitle: 'Batu kunci terakota',
              role: 'Titik tempa',
              body: 'Pusat persegi yang mengunci kedua sisi menjadi satu tim utuh saat keterampilan saling melengkapi.',
              detail:
                'Titik pertemuan di tengah grid 32 × 32 — tempat kecocokan keahlian ditempa menjadi tim kampus yang siap eksekusi.',
              swatch: 'var(--sf-action)',
            },
          ]
        : [
            {
              id: 'upper' as LogoPartId,
              index: '01',
              shortTitle: 'Upper bracket',
              role: 'Student builders',
              body: 'Verified university students stepping forward with distinct technical and creative skills.',
              detail:
                'Anchored at the top-left corner and reaching inward — representing students bringing real skills into the open.',
              swatch: 'var(--text-primary)',
            },
            {
              id: 'lower' as LogoPartId,
              index: '02',
              shortTitle: 'Lower bracket',
              role: 'Campus projects',
              body: 'Hackathons, capstones, and student-led ventures with open roles ready for the right fit.',
              detail:
                'Mirrored at the bottom-right corner — representing active campus teams looking for the exact missing teammate.',
              swatch: 'var(--text-primary)',
            },
            {
              id: 'keystone' as LogoPartId,
              index: '03',
              shortTitle: 'Terracotta keystone',
              role: 'The forge',
              body: 'The center square that locks both brackets together where complementary skills become a squad.',
              detail:
                'Centered on the 32 × 32 architectural grid — the lock point where talent and opportunity forge into one working team.',
              swatch: 'var(--sf-action)',
            },
          ],
    [isId]
  );

  const activePartMeta = parts.find((item) => item.id === activePart) ?? null;

  const upperOffset = isStriking
    ? -4.4
    : exploded
      ? -3.4
      : activePart === 'upper'
        ? -2.0
        : 0;
  const lowerOffset = isStriking
    ? 4.4
    : exploded
      ? 3.4
      : activePart === 'lower'
        ? 2.0
        : 0;
  const keystoneScale = isStriking
    ? 0.78
    : activePart === 'keystone'
      ? 1.2
      : exploded
        ? 1.08
        : 1;

  const partOpacity = (id: LogoPartId) =>
    activePart === null || activePart === id ? 1 : 0.24;

  return (
    <ModalPortal>
      <AnimatePresence>
        {open && (
          <motion.div
            key="sf-logo-story-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0.01 : 0.24, ease: EASE_EDITORIAL }}
            onClick={(event) => {
              if (event.target === event.currentTarget) onClose();
            }}
            data-lenis-prevent
            className="fixed inset-0 z-[200] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/45 p-4 backdrop-blur-sm sm:p-6"
          >
            <motion.div
              ref={dialogRef}
              key="sf-logo-story-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="sf-logo-story-title"
              tabIndex={-1}
              initial={{
                opacity: 0,
                x: popOffset.x,
                y: popOffset.y,
                scale: popOffset.scale,
              }}
              animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              exit={{
                opacity: 0,
                x: popOffset.x,
                y: popOffset.y,
                scale: popOffset.scale,
              }}
              transition={{ duration: reduced ? 0.01 : 0.44, ease: EASE_EDITORIAL }}
              className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[0_24px_64px_rgba(31,27,22,0.18)] focus:outline-none"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-6 py-4">
                <div>
                  <h2
                    id="sf-logo-story-title"
                    className="text-lg font-medium tracking-[-0.02em] text-[var(--text-primary)]"
                  >
                    {isId ? 'Makna logo SkillForge' : 'The SkillForge mark'}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {isId
                      ? 'Klik banner atau tiap bagian untuk melihat cara ketiganya saling mengunci'
                      : 'Click the banner or any piece below to see how the mark locks together'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={isId ? 'Tutup dialog' : 'Close dialog'}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Body: Interactive SkillForge Banner + Smooth Animated Breakdown */}
              <div className="space-y-4 p-6">
                {/* Full-Width Interactive SkillForge Banner (Logo Mark + SkillForge Wordmark) */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={triggerForgeStrike}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      triggerForgeStrike();
                    }
                  }}
                  aria-label={
                    isId
                      ? 'Banner SkillForge — klik untuk memicu animasi tempa'
                      : 'SkillForge banner — click to trigger forge lock animation'
                  }
                  data-sf-logo-banner
                  className="group relative cursor-pointer overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-6 py-7 transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sf-action)]/45 sm:px-8 sm:py-8"
                >
                  {/* Subtle architectural grid backdrop */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-40"
                    style={{
                      backgroundImage:
                        'linear-gradient(to right, var(--border-subtle) 1px, transparent 1px), linear-gradient(to bottom, var(--border-subtle) 1px, transparent 1px)',
                      backgroundSize: '28px 28px',
                    }}
                  />

                  {/* Top-left coordinate & top-right live state */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-2.5 font-mono text-[10px] tabular-nums text-[var(--text-muted)]"
                  >
                    32 × 32
                  </span>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3.5 top-2.5 font-mono text-[10px] tabular-nums text-[var(--text-muted)]"
                  >
                    {exploded
                      ? isId
                        ? 'Terurai'
                        : 'Exploded'
                      : strikeTick > 0
                        ? isId
                          ? `Ditempa ×${strikeTick}`
                          : `Forged ×${strikeTick}`
                        : isId
                          ? 'Klik banner'
                          : 'Click banner'}
                  </span>

                  {/* Banner Lockup: Interactive 3-Part Mark + SkillForge Wordmark */}
                  <div
                    key={replayTick}
                    className="relative flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-6"
                  >
                    {/* Animated 3-Piece SVG Mark */}
                    <svg
                      width={76}
                      height={76}
                      viewBox="0 0 32 32"
                      fill="none"
                      role="img"
                      aria-label="SkillForge mark geometry"
                      className="shrink-0 overflow-visible"
                    >
                      {/* Local specimen crosshair */}
                      <g stroke="var(--border-subtle)" strokeWidth="0.4">
                        <line x1="2" y1="16" x2="30" y2="16" strokeDasharray="1.2 1.8" />
                        <line x1="16" y1="2" x2="16" y2="30" strokeDasharray="1.2 1.8" />
                      </g>

                      {/* Forge strike ripple rings */}
                      {strikeTick > 0 && !reduced && (
                        <g key={`strike-${strikeTick}`}>
                          <motion.circle
                            cx="16"
                            cy="16"
                            r="9"
                            stroke="var(--sf-action)"
                            strokeWidth="1.2"
                            fill="none"
                            style={{ transformOrigin: '16px 16px' }}
                            initial={{ opacity: 0.75, scale: 0.45 }}
                            animate={{ opacity: 0, scale: 2.15 }}
                            transition={{ duration: 0.56, ease: EASE_EDITORIAL }}
                          />
                          <motion.circle
                            cx="16"
                            cy="16"
                            r="6"
                            stroke="var(--text-primary)"
                            strokeWidth="0.8"
                            fill="none"
                            style={{ transformOrigin: '16px 16px' }}
                            initial={{ opacity: 0.45, scale: 0.6 }}
                            animate={{ opacity: 0, scale: 1.75 }}
                            transition={{ duration: 0.48, delay: 0.05, ease: EASE_EDITORIAL }}
                          />
                        </g>
                      )}

                      {/* 01 · Top-left bracket */}
                      <motion.path
                        d="M6 4H18A1 1 0 0 1 19 5V9A1 1 0 0 1 18 10H11.5A1.5 1.5 0 0 0 10 11.5V18A1 1 0 0 1 9 19H5A1 1 0 0 1 4 18V6A2 2 0 0 1 6 4Z"
                        fill="var(--text-primary)"
                        initial={reduced ? false : { opacity: 0, x: -7, y: -7 }}
                        animate={{
                          opacity: partOpacity('upper'),
                          x: upperOffset,
                          y: upperOffset,
                        }}
                        transition={reduced ? { duration: 0.01 } : SPRING_TACTILE}
                        onMouseEnter={() => setHoveredPart('upper')}
                        onMouseLeave={() => setHoveredPart(null)}
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedPart((curr) => (curr === 'upper' ? null : 'upper'));
                        }}
                        className="cursor-pointer"
                      />

                      {/* 02 · Bottom-right bracket */}
                      <motion.path
                        d="M26 28H14A1 1 0 0 1 13 27V23A1 1 0 0 1 14 22H20.5A1.5 1.5 0 0 0 22 20.5V14A1 1 0 0 1 23 13H27A1 1 0 0 1 28 14V26A2 2 0 0 1 26 28Z"
                        fill="var(--text-primary)"
                        initial={reduced ? false : { opacity: 0, x: 7, y: 7 }}
                        animate={{
                          opacity: partOpacity('lower'),
                          x: lowerOffset,
                          y: lowerOffset,
                        }}
                        transition={
                          reduced
                            ? { duration: 0.01 }
                            : { ...SPRING_TACTILE, delay: strikeTick === 0 && !exploded && !activePart ? 0.07 : 0 }
                        }
                        onMouseEnter={() => setHoveredPart('lower')}
                        onMouseLeave={() => setHoveredPart(null)}
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedPart((curr) => (curr === 'lower' ? null : 'lower'));
                        }}
                        className="cursor-pointer"
                      />

                      {/* 03 · Terracotta keystone */}
                      <motion.rect
                        x="13"
                        y="13"
                        width="6"
                        height="6"
                        rx="1.5"
                        fill="var(--sf-action)"
                        style={{ transformOrigin: '16px 16px' }}
                        initial={reduced ? false : { opacity: 0, scale: 0.2 }}
                        animate={{
                          opacity: partOpacity('keystone'),
                          scale: keystoneScale,
                          rotate: isStriking ? 12 : 0,
                        }}
                        transition={
                          reduced
                            ? { duration: 0.01 }
                            : { ...SPRING_TACTILE, delay: strikeTick === 0 && !exploded && !activePart ? 0.16 : 0 }
                        }
                        onMouseEnter={() => setHoveredPart('keystone')}
                        onMouseLeave={() => setHoveredPart(null)}
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedPart((curr) => (curr === 'keystone' ? null : 'keystone'));
                        }}
                        className="cursor-pointer"
                      />
                    </svg>

                    {/* Banner Wordmark & Subtitle */}
                    <div className="flex flex-col items-center text-center sm:items-start sm:text-left">
                      <div className="flex items-baseline overflow-hidden text-4xl font-semibold leading-none tracking-[-0.03em] sm:text-[44px]">
                        <motion.span
                          initial={reduced ? false : { opacity: 0, y: 14 }}
                          animate={{
                            opacity: activePart === 'keystone' ? 0.55 : 1,
                            y: 0,
                            x: isStriking ? -2 : 0,
                          }}
                          transition={{ duration: reduced ? 0.01 : 0.42, delay: 0.14, ease: EASE_EDITORIAL }}
                          className="text-[var(--text-primary)]"
                        >
                          Skill
                        </motion.span>
                        <motion.span
                          initial={reduced ? false : { opacity: 0, y: 14 }}
                          animate={{
                            opacity: 1,
                            y: 0,
                            x: isStriking ? 2 : 0,
                            scale: activePart === 'keystone' ? 1.03 : 1,
                          }}
                          transition={{ duration: reduced ? 0.01 : 0.42, delay: 0.22, ease: EASE_EDITORIAL }}
                          style={{ transformOrigin: 'left center' }}
                          className="text-[var(--sf-action)]"
                        >
                          Forge
                        </motion.span>
                      </div>
                      <motion.p
                        initial={reduced ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: reduced ? 0.01 : 0.36, delay: 0.3, ease: EASE_EDITORIAL }}
                        className="mt-2 text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {isId
                          ? 'Papan Proyek & Pembentukan Tim Kampus'
                          : 'Campus Project & Squad Matching'}
                      </motion.p>
                    </div>
                  </div>
                </div>

                {/* Interactive Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <motion.button
                      type="button"
                      whileTap={reduced ? undefined : { scale: 0.96 }}
                      onClick={triggerForgeStrike}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--sf-action)]/45 bg-[var(--sf-action)]/10 px-3 text-xs font-medium text-[var(--sf-action)] transition-colors hover:bg-[var(--sf-action)]/15"
                    >
                      <Hammer className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isId ? 'Tempa' : 'Forge'}</span>
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={reduced ? undefined : { scale: 0.96 }}
                      onClick={() => setExploded((prev) => !prev)}
                      aria-pressed={exploded}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
                        exploded
                          ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {exploded
                          ? isId
                            ? 'Satukan'
                            : 'Assemble'
                          : isId
                            ? 'Uraikan'
                            : 'Explode'}
                      </span>
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={reduced ? undefined : { scale: 0.96 }}
                      onClick={() => {
                        setExploded(false);
                        setSelectedPart(null);
                        setHoveredPart(null);
                        setReplayTick((prev) => prev + 1);
                      }}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isId ? 'Ulangi' : 'Replay'}</span>
                    </motion.button>
                  </div>

                  <motion.button
                    type="button"
                    whileTap={reduced ? undefined : { scale: 0.96 }}
                    onClick={cycleNextPart}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    <span>{isId ? 'Bagian berikutnya' : 'Next part'}</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </motion.button>
                </div>

                {/* 3 Clickable Part Cards with Smooth layoutId Active Highlight */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {parts.map((part) => {
                    const isFocused = activePart === part.id;
                    return (
                      <motion.button
                        key={part.id}
                        type="button"
                        whileTap={reduced ? undefined : { scale: 0.98 }}
                        onMouseEnter={() => setHoveredPart(part.id)}
                        onMouseLeave={() => setHoveredPart(null)}
                        onFocus={() => setHoveredPart(part.id)}
                        onBlur={() => setHoveredPart(null)}
                        onClick={() =>
                          setSelectedPart((curr) => (curr === part.id ? null : part.id))
                        }
                        aria-pressed={selectedPart === part.id}
                        className="relative flex flex-col items-start rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)]/60 p-3.5 text-left transition-colors hover:border-[var(--border-strong)]"
                      >
                        {isFocused && (
                          <motion.span
                            layoutId="sf-logo-active-card"
                            transition={reduced ? { duration: 0.01 } : SPRING_TACTILE}
                            className="pointer-events-none absolute inset-0 rounded-xl border border-[var(--sf-action)]/45 bg-[var(--bg-elevated)]"
                          />
                        )}
                        <div className="relative z-10 flex w-full items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-medium tabular-nums text-[var(--text-muted)]">
                            {part.index}
                          </span>
                          <span
                            aria-hidden="true"
                            className="h-2.5 w-2.5 rounded-[3px]"
                            style={{ backgroundColor: part.swatch }}
                          />
                        </div>
                        <p className="relative z-10 mt-2 text-[13px] font-medium leading-snug text-[var(--text-primary)]">
                          {part.shortTitle}
                        </p>
                        <p className="relative z-10 mt-0.5 text-xs text-[var(--text-secondary)]">
                          {part.role}
                        </p>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Smooth Animated Live Explanation Spotlight */}
                <div className="min-h-[84px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)]/50 px-4 py-3.5">
                  <AnimatePresence mode="wait">
                    {activePartMeta ? (
                      <motion.div
                        key={activePartMeta.id}
                        initial={reduced ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduced ? undefined : { opacity: 0, y: -6 }}
                        transition={{ duration: reduced ? 0.01 : 0.22, ease: EASE_EDITORIAL }}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 rounded-[2px]"
                            style={{ backgroundColor: activePartMeta.swatch }}
                          />
                          <p className="text-xs font-medium text-[var(--text-primary)]">
                            {activePartMeta.index} · {activePartMeta.shortTitle} — {activePartMeta.role}
                          </p>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {activePartMeta.body} {activePartMeta.detail}
                        </p>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="overview"
                        initial={reduced ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduced ? undefined : { opacity: 0, y: -6 }}
                        transition={{ duration: reduced ? 0.01 : 0.22, ease: EASE_EDITORIAL }}
                      >
                        <p className="text-xs font-medium text-[var(--text-primary)]">
                          {isId ? 'Tiga bentuk, satu tujuan' : 'Three pieces, one lock'}
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {isId
                            ? 'Logo SkillForge memadukan dua siku yang saling berhadapan dengan satu batu kunci terakota di tengah — melambangkan mahasiswa dan proyek kampus yang bertemu lalu mengunci menjadi satu tim. Klik banner di atas atau pilih bagian 01–03 untuk menjelajah.'
                            : 'The SkillForge mark joins two opposing brackets around a central terracotta keystone — symbolizing verified students and campus projects locking together into a working squad. Click the banner above or pick parts 01–03 to explore.'}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between gap-4 border-t border-[var(--border-subtle)] bg-[var(--bg-inset)]/50 px-6 py-3 text-xs text-[var(--text-muted)]">
                <span>
                  {isId
                    ? 'Tip: klik langsung pada logo di banner untuk menyorot bagiannya'
                    : 'Tip: click the banner to forge, or click any bracket directly'}
                </span>
                <span className="hidden items-center gap-1.5 sm:inline-flex">
                  <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                    Esc
                  </kbd>
                  <span>{isId ? 'tutup' : 'close'}</span>
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ModalPortal>
  );
}
