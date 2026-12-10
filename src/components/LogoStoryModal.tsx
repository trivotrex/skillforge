'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion as motionBase } from 'motion/react';
import { ChevronRight, Hammer, Layers, RotateCcw, X } from 'lucide-react';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { useLanguage } from '@/context/LanguageContext';
import { useMotionPreference } from '@/components/motion/MotionProvider';

const motion = motionBase as any;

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

interface StrikeBurst {
  id: number;
  multiplier: number;
  combo: number;
  sparks: Array<{
    angle: number;
    distance: number;
    size: number;
    color: string;
  }>;
}

const EASE_EDITORIAL: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SPRING_TACTILE = { type: 'spring' as const, stiffness: 420, damping: 24, mass: 0.75 };
const PART_ORDER: LogoPartId[] = ['upper', 'lower', 'keystone'];
const COMBO_WINDOW_MS = 1600;

function getComboMultiplier(combo: number): number {
  if (combo >= 10) return 5;
  if (combo >= 6) return 3;
  if (combo >= 3) return 2;
  return 1;
}

function getComboLabel(combo: number, isId: boolean): string {
  if (combo >= 10) return isId ? 'Maksimal' : 'Overdrive';
  if (combo >= 6) return isId ? 'Membara' : 'Blazing';
  if (combo >= 3) return isId ? 'Panas' : 'Heated';
  return isId ? 'Ditempa' : 'Struck';
}

function buildSparks(combo: number, seed: number) {
  const count = combo >= 10 ? 12 : combo >= 6 ? 10 : combo >= 3 ? 8 : 6;
  const palette = ['#d94826', '#ff5e3a', '#f59e0b', '#fb923c'];
  return Array.from({ length: count }, (_, idx) => {
    const baseAngle = (idx / count) * Math.PI * 2;
    const jitter = (((seed * 31 + idx * 17) % 11) - 5) * 0.05;
    const distance = 15 + ((seed * 13 + idx * 7) % 10) + (combo >= 6 ? 4 : 0);
    const size = idx % 2 === 0 ? 2.4 : 1.7;
    const color = palette[(idx + seed) % palette.length];
    return {
      angle: baseAngle + jitter,
      distance,
      size,
      color,
    };
  });
}

export function LogoStoryModal({ open, originRect, onClose }: LogoStoryModalProps) {
  const { language } = useLanguage();
  const { explicitReduced } = useMotionPreference();
  const isId = language === 'id';

  const dialogRef = useRef<HTMLDivElement>(null);
  const strikeTimerRef = useRef<number | null>(null);
  const comboTimerRef = useRef<number | null>(null);
  const burstCounterRef = useRef(0);

  const [selectedPart, setSelectedPart] = useState<LogoPartId | null>(null);
  const [hoveredPart, setHoveredPart] = useState<LogoPartId | null>(null);
  const [exploded, setExploded] = useState(false);
  const [replayTick, setReplayTick] = useState(0);
  const [isStriking, setIsStriking] = useState(false);
  const [combo, setCombo] = useState(0);
  const [totalForged, setTotalForged] = useState(0);
  const [comboBarTick, setComboBarTick] = useState(0);
  const [bursts, setBursts] = useState<StrikeBurst[]>([]);

  const activePart = hoveredPart ?? selectedPart;
  const multiplier = getComboMultiplier(combo);

  useEffect(() => {
    if (!open) return;
    setSelectedPart(null);
    setHoveredPart(null);
    setExploded(false);
    setIsStriking(false);
    setCombo(0);
    setTotalForged(0);
    setComboBarTick(0);
    setBursts([]);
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
      if (strikeTimerRef.current !== null) window.clearTimeout(strikeTimerRef.current);
      if (comboTimerRef.current !== null) window.clearTimeout(comboTimerRef.current);
    };
  }, [open, onClose]);

  const triggerForgeStrike = useCallback(() => {
    setExploded(false);
    burstCounterRef.current += 1;
    const burstId = burstCounterRef.current;

    setCombo((prevCombo) => {
      const nextCombo = prevCombo + 1;
      const nextMult = getComboMultiplier(nextCombo);
      setTotalForged((prevTotal) => prevTotal + nextMult);
      setComboBarTick((prev) => prev + 1);

      if (!explicitReduced) {
        const nextBurst: StrikeBurst = {
          id: burstId,
          multiplier: nextMult,
          combo: nextCombo,
          sparks: buildSparks(nextCombo, burstId),
        };
        setBursts((prev) => [...prev.slice(-3), nextBurst]);
        window.setTimeout(() => {
          setBursts((prev) => prev.filter((item) => item.id !== burstId));
        }, 650);
      }

      return nextCombo;
    });

    if (comboTimerRef.current !== null) {
      window.clearTimeout(comboTimerRef.current);
    }
    comboTimerRef.current = window.setTimeout(() => {
      setCombo(0);
      comboTimerRef.current = null;
    }, COMBO_WINDOW_MS);

    if (explicitReduced) return;

    setIsStriking(true);
    if (strikeTimerRef.current !== null) {
      window.clearTimeout(strikeTimerRef.current);
    }
    strikeTimerRef.current = window.setTimeout(() => {
      setIsStriking(false);
      strikeTimerRef.current = null;
    }, 150);
  }, [explicitReduced]);

  const cycleNextPart = useCallback(() => {
    setSelectedPart((current) => {
      if (current === null) return PART_ORDER[0];
      const idx = PART_ORDER.indexOf(current);
      return PART_ORDER[(idx + 1) % PART_ORDER.length];
    });
  }, []);

  const popOffset = useMemo(() => {
    if (!originRect || typeof window === 'undefined' || explicitReduced) {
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
  }, [originRect, explicitReduced]);

  const parts = useMemo(
    () =>
      isId
        ? [
            {
              id: 'upper' as LogoPartId,
              index: '01',
              shortTitle: 'Siku kiri atas',
              role: 'Talenta mahasiswa',
              body: 'Mahasiswa terverifikasi kampus yang membawa keahlian spesifik untuk berkolaborasi lintas jurusan.',
              swatch: 'var(--text-primary)',
            },
            {
              id: 'lower' as LogoPartId,
              index: '02',
              shortTitle: 'Siku kanan bawah',
              role: 'Proyek & peran terbuka',
              body: 'Hackathon, riset tugas akhir, dan inisiatif kampus yang siap menyambut rekan satu tim yang tepat.',
              swatch: 'var(--text-primary)',
            },
            {
              id: 'keystone' as LogoPartId,
              index: '03',
              shortTitle: 'Batu kunci terakota',
              role: 'Titik tempa',
              body: 'Pusat persegi di grid 32 × 32 yang mengunci talenta dan peluang menjadi satu tim kampus utuh.',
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
              swatch: 'var(--text-primary)',
            },
            {
              id: 'lower' as LogoPartId,
              index: '02',
              shortTitle: 'Lower bracket',
              role: 'Campus projects',
              body: 'Hackathons, capstones, and student-led ventures with open roles ready for the right fit.',
              swatch: 'var(--text-primary)',
            },
            {
              id: 'keystone' as LogoPartId,
              index: '03',
              shortTitle: 'Terracotta keystone',
              role: 'The forge',
              body: 'Centered on the 32 × 32 grid — the lock point where talent and opportunity forge into one squad.',
              swatch: 'var(--sf-action)',
            },
          ],
    [isId]
  );

  const activePartMeta = parts.find((item) => item.id === activePart) ?? null;

  const strikeRecoil = combo >= 6 ? 6.2 : combo >= 3 ? 5.2 : 4.4;
  const upperOffset = isStriking
    ? -strikeRecoil
    : exploded
      ? -3.4
      : activePart === 'upper'
        ? -2.0
        : 0;
  const lowerOffset = isStriking
    ? strikeRecoil
    : exploded
      ? 3.4
      : activePart === 'lower'
        ? 2.0
        : 0;
  const keystoneScale = isStriking
    ? 0.72
    : activePart === 'keystone'
      ? 1.22
      : exploded
        ? 1.08
        : combo >= 6
          ? 1.08
          : 1;

  const partOpacity = (id: LogoPartId) =>
    activePart === null || activePart === id ? 1 : 0.24;

  const latestBurst = bursts[bursts.length - 1] ?? null;

  return (
    <ModalPortal>
      <AnimatePresence>
        {open && (
          <motion.div
            key="sf-logo-story-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: explicitReduced ? 0.01 : 0.24, ease: EASE_EDITORIAL }}
            onClick={(event: React.MouseEvent) => {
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
              transition={{ duration: explicitReduced ? 0.01 : 0.44, ease: EASE_EDITORIAL }}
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
                      ? 'Klik banner berulang kali untuk membangun combo tempa, atau sorot bagian 01–03'
                      : 'Tap the banner repeatedly to build a forge combo, or inspect parts 01–03'}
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

              {/* Body */}
              <div className="space-y-4 p-6">
                {/* Full-Width Interactive SkillForge Banner */}
                <motion.div
                  role="button"
                  tabIndex={0}
                  onClick={triggerForgeStrike}
                  onKeyDown={(event: React.KeyboardEvent) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      triggerForgeStrike();
                    }
                  }}
                  animate={
                    isStriking && !explicitReduced
                      ? {
                          scale: [1, 0.985, 1.012, 1],
                          x: combo >= 6 ? [0, -3, 3, -1.5, 0] : [0, -1.5, 1.5, 0],
                        }
                      : { scale: 1, x: 0 }
                  }
                  transition={{ duration: 0.18, ease: EASE_EDITORIAL }}
                  aria-label={
                    isId
                      ? 'Banner SkillForge — klik untuk memicu animasi tempa dan combo'
                      : 'SkillForge banner — click to trigger forge slam and combo'
                  }
                  data-sf-logo-banner
                  className={`group relative cursor-pointer select-none overflow-hidden rounded-xl border px-6 py-7 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sf-action)]/45 sm:px-8 sm:py-8 ${
                    isStriking || combo >= 3
                      ? 'border-[var(--sf-action)]/55 bg-[var(--bg-inset)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {/* Architectural grid */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-40"
                    style={{
                      backgroundImage:
                        'linear-gradient(to right, var(--border-subtle) 1px, transparent 1px), linear-gradient(to bottom, var(--border-subtle) 1px, transparent 1px)',
                      backgroundSize: '28px 28px',
                    }}
                  />

                  {/* Subtle warm flash on strike */}
                  {latestBurst && !explicitReduced && (
                    <motion.div
                      key={`flash-${latestBurst.id}`}
                      aria-hidden="true"
                      initial={{ opacity: combo >= 6 ? 0.24 : 0.14 }}
                      animate={{ opacity: 0 }}
                      transition={{ duration: 0.34, ease: EASE_EDITORIAL }}
                      className="pointer-events-none absolute inset-0 bg-[var(--sf-action)]"
                    />
                  )}

                  {/* Top-left coordinate */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-2.5 font-mono text-[10px] tabular-nums text-[var(--text-muted)]"
                  >
                    32 × 32
                  </span>

                  {/* Top-right live combo multiplier & score */}
                  <div
                    data-sf-forge-status
                    className="pointer-events-none absolute right-3.5 top-2.5 flex items-center gap-2 font-mono text-[11px] tabular-nums"
                  >
                    {combo > 0 ? (
                      <motion.span
                        key={`combo-${comboBarTick}`}
                        initial={explicitReduced ? false : { scale: 1.32, y: -2 }}
                        animate={{ scale: 1, y: 0 }}
                        transition={SPRING_TACTILE}
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-semibold ${
                          multiplier >= 5
                            ? 'border-[var(--sf-action)] bg-[var(--sf-action)] text-white'
                            : multiplier >= 2
                              ? 'border-[var(--sf-action)]/55 bg-[var(--sf-action)]/15 text-[var(--sf-action)]'
                              : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                        }`}
                      >
                        <span>{getComboLabel(combo, isId)}</span>
                        <span>{multiplier}×</span>
                        <span className="opacity-75">· {combo}</span>
                      </motion.span>
                    ) : (
                      <span className="text-[10px] text-[var(--text-muted)]">
                        {exploded
                          ? isId
                            ? 'Terurai'
                            : 'Exploded'
                          : totalForged > 0
                            ? isId
                              ? `Total tempa ${totalForged}`
                              : `Forged ${totalForged}`
                            : isId
                              ? 'Klik banner'
                              : 'Click banner'}
                      </span>
                    )}
                  </div>

                  {/* Banner Lockup: Interactive 3-Part Mark + SkillForge Wordmark */}
                  <div
                    key={replayTick}
                    className="relative flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-6"
                  >
                    {/* Animated 3-Piece SVG Mark + Radial Sparks */}
                    <div className="relative flex items-center justify-center">
                      {/* Floating +N multiplier pop badge */}
                      {bursts.map((burst) => (
                        <motion.span
                          key={`pop-${burst.id}`}
                          aria-hidden="true"
                          initial={{ opacity: 1, y: -4, scale: 0.7 }}
                          animate={{ opacity: 0, y: -38, scale: 1.15 }}
                          transition={{ duration: 0.56, ease: EASE_EDITORIAL }}
                          className="pointer-events-none absolute -top-2 z-20 font-mono text-xs font-semibold tabular-nums text-[var(--sf-action)]"
                        >
                          +{burst.multiplier}
                          {burst.multiplier > 1 ? ` (${burst.multiplier}×)` : ''}
                        </motion.span>
                      ))}

                      <svg
                        width={76}
                        height={76}
                        viewBox="0 0 32 32"
                        fill="none"
                        role="img"
                        aria-label={isId ? 'Geometri logo SkillForge' : 'SkillForge mark geometry'}
                        className="shrink-0 overflow-visible"
                      >
                        {/* Local specimen crosshair */}
                        <g stroke="var(--border-subtle)" strokeWidth="0.4">
                          <line x1="2" y1="16" x2="30" y2="16" strokeDasharray="1.2 1.8" />
                          <line x1="16" y1="2" x2="16" y2="30" strokeDasharray="1.2 1.8" />
                        </g>

                        {/* Forge strike shockwaves & radial sparks */}
                        {bursts.map((burst) => (
                          <g key={`burst-${burst.id}`}>
                            <motion.circle
                              cx="16"
                              cy="16"
                              r="9"
                              stroke="var(--sf-action)"
                              strokeWidth={burst.multiplier >= 3 ? '1.6' : '1.2'}
                              fill="none"
                              style={{ transformOrigin: '16px 16px' }}
                              initial={{ opacity: 0.85, scale: 0.35 }}
                              animate={{ opacity: 0, scale: burst.multiplier >= 3 ? 2.5 : 2.1 }}
                              transition={{ duration: 0.52, ease: EASE_EDITORIAL }}
                            />
                            <motion.circle
                              cx="16"
                              cy="16"
                              r="6"
                              stroke="var(--text-primary)"
                              strokeWidth="0.8"
                              fill="none"
                              style={{ transformOrigin: '16px 16px' }}
                              initial={{ opacity: 0.5, scale: 0.55 }}
                              animate={{ opacity: 0, scale: 1.85 }}
                              transition={{ duration: 0.44, delay: 0.04, ease: EASE_EDITORIAL }}
                            />
                            {burst.sparks.map((spark, sIdx) => (
                              <motion.rect
                                key={`${burst.id}-s-${sIdx}`}
                                x={16 - spark.size / 2}
                                y={16 - spark.size / 2}
                                width={spark.size}
                                height={spark.size}
                                rx={0.6}
                                fill={spark.color}
                                style={{ transformOrigin: '16px 16px' }}
                                initial={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
                                animate={{
                                  opacity: 0,
                                  x: Math.cos(spark.angle) * spark.distance,
                                  y: Math.sin(spark.angle) * spark.distance,
                                  scale: 0.3,
                                  rotate: 90,
                                }}
                                transition={{ duration: 0.52, ease: EASE_EDITORIAL }}
                              />
                            ))}
                          </g>
                        ))}

                        {/* 01 · Top-left bracket */}
                        <motion.path
                          d="M6 4H18A1 1 0 0 1 19 5V9A1 1 0 0 1 18 10H11.5A1.5 1.5 0 0 0 10 11.5V18A1 1 0 0 1 9 19H5A1 1 0 0 1 4 18V6A2 2 0 0 1 6 4Z"
                          fill="var(--text-primary)"
                          initial={explicitReduced ? false : { opacity: 0, x: -7, y: -7 }}
                          animate={{
                            opacity: partOpacity('upper'),
                            x: upperOffset,
                            y: upperOffset,
                          }}
                          transition={explicitReduced ? { duration: 0.01 } : SPRING_TACTILE}
                          onMouseEnter={() => setHoveredPart('upper')}
                          onMouseLeave={() => setHoveredPart(null)}
                          onClick={(event: React.MouseEvent) => {
                            event.stopPropagation();
                            setSelectedPart((curr) => (curr === 'upper' ? null : 'upper'));
                          }}
                          className="cursor-pointer"
                        />

                        {/* 02 · Bottom-right bracket */}
                        <motion.path
                          d="M26 28H14A1 1 0 0 1 13 27V23A1 1 0 0 1 14 22H20.5A1.5 1.5 0 0 0 22 20.5V14A1 1 0 0 1 23 13H27A1 1 0 0 1 28 14V26A2 2 0 0 1 26 28Z"
                          fill="var(--text-primary)"
                          initial={explicitReduced ? false : { opacity: 0, x: 7, y: 7 }}
                          animate={{
                            opacity: partOpacity('lower'),
                            x: lowerOffset,
                            y: lowerOffset,
                          }}
                          transition={
                            explicitReduced
                              ? { duration: 0.01 }
                              : {
                                  ...SPRING_TACTILE,
                                  delay: totalForged === 0 && !exploded && !activePart ? 0.07 : 0,
                                }
                          }
                          onMouseEnter={() => setHoveredPart('lower')}
                          onMouseLeave={() => setHoveredPart(null)}
                          onClick={(event: React.MouseEvent) => {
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
                          initial={explicitReduced ? false : { opacity: 0, scale: 0.2 }}
                          animate={{
                            opacity: partOpacity('keystone'),
                            scale: keystoneScale,
                            rotate: isStriking ? 18 : 0,
                          }}
                          transition={
                            explicitReduced
                              ? { duration: 0.01 }
                              : {
                                  ...SPRING_TACTILE,
                                  delay: totalForged === 0 && !exploded && !activePart ? 0.16 : 0,
                                }
                          }
                          onMouseEnter={() => setHoveredPart('keystone')}
                          onMouseLeave={() => setHoveredPart(null)}
                          onClick={(event: React.MouseEvent) => {
                            event.stopPropagation();
                            setSelectedPart((curr) => (curr === 'keystone' ? null : 'keystone'));
                          }}
                          className="cursor-pointer"
                        />
                      </svg>
                    </div>

                    {/* Banner Wordmark & Subtitle */}
                    <div className="flex flex-col items-center text-center sm:items-start sm:text-left">
                      <div className="flex items-baseline overflow-hidden text-4xl font-semibold leading-none tracking-[-0.03em] sm:text-[44px]">
                        <motion.span
                          initial={explicitReduced ? false : { opacity: 0, y: 14 }}
                          animate={{
                            opacity: activePart === 'keystone' ? 0.55 : 1,
                            y: 0,
                            x: isStriking ? -3 : 0,
                          }}
                          transition={{
                            duration: explicitReduced ? 0.01 : 0.36,
                            delay: totalForged === 0 ? 0.14 : 0,
                            ease: EASE_EDITORIAL,
                          }}
                          className="text-[var(--text-primary)]"
                        >
                          Skill
                        </motion.span>
                        <motion.span
                          initial={explicitReduced ? false : { opacity: 0, y: 14 }}
                          animate={{
                            opacity: 1,
                            y: 0,
                            x: isStriking ? 3 : 0,
                            scale: isStriking ? 1.06 : activePart === 'keystone' ? 1.03 : 1,
                          }}
                          transition={{
                            duration: explicitReduced ? 0.01 : 0.36,
                            delay: totalForged === 0 ? 0.22 : 0,
                            ease: EASE_EDITORIAL,
                          }}
                          style={{ transformOrigin: 'left center' }}
                          className="text-[var(--sf-action)]"
                        >
                          Forge
                        </motion.span>
                      </div>
                      <motion.p
                        initial={explicitReduced ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: explicitReduced ? 0.01 : 0.36,
                          delay: 0.3,
                          ease: EASE_EDITORIAL,
                        }}
                        className="mt-2 text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {isId
                          ? 'Papan Proyek & Pembentukan Tim Kampus'
                          : 'Campus Project & Squad Matching'}
                      </motion.p>
                    </div>
                  </div>

                  {/* Draining combo timer bar along the bottom edge */}
                  {combo > 0 && (
                    <motion.div
                      key={`timer-${comboBarTick}`}
                      aria-hidden="true"
                      initial={{ scaleX: 1 }}
                      animate={{ scaleX: 0 }}
                      transition={{ duration: COMBO_WINDOW_MS / 1000, ease: 'linear' }}
                      style={{ transformOrigin: 'left center' }}
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-[var(--sf-action)]"
                    />
                  )}
                </motion.div>

                {/* Interactive Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <motion.button
                      type="button"
                      whileTap={explicitReduced ? undefined : { scale: 0.94 }}
                      onClick={triggerForgeStrike}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--sf-action)]/45 bg-[var(--sf-action)]/10 px-3 text-xs font-medium text-[var(--sf-action)] transition-colors hover:bg-[var(--sf-action)]/15"
                    >
                      <Hammer className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {isId ? 'Tempa' : 'Forge'}
                        {combo > 0 ? ` ${multiplier}×` : ''}
                      </span>
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={explicitReduced ? undefined : { scale: 0.96 }}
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
                      whileTap={explicitReduced ? undefined : { scale: 0.96 }}
                      onClick={() => {
                        setExploded(false);
                        setSelectedPart(null);
                        setHoveredPart(null);
                        setCombo(0);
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
                    whileTap={explicitReduced ? undefined : { scale: 0.96 }}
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
                        whileTap={explicitReduced ? undefined : { scale: 0.98 }}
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
                            transition={explicitReduced ? { duration: 0.01 } : SPRING_TACTILE}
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

                {/* Fixed-Height Explanation Spotlight (zero layout shift on rapid hover) */}
                <div
                  data-sf-logo-explanation
                  className="flex h-[108px] items-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)]/50 px-4 sm:h-[96px]"
                >
                  <AnimatePresence mode="wait">
                    {activePartMeta ? (
                      <motion.div
                        key={activePartMeta.id}
                        initial={explicitReduced ? false : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={explicitReduced ? undefined : { opacity: 0, y: -4 }}
                        transition={{ duration: explicitReduced ? 0.01 : 0.16, ease: EASE_EDITORIAL }}
                        className="w-full"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 shrink-0 rounded-[2px]"
                            style={{ backgroundColor: activePartMeta.swatch }}
                          />
                          <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                            {activePartMeta.index} · {activePartMeta.shortTitle} — {activePartMeta.role}
                          </p>
                        </div>
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {activePartMeta.body}
                        </p>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="overview"
                        initial={explicitReduced ? false : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={explicitReduced ? undefined : { opacity: 0, y: -4 }}
                        transition={{ duration: explicitReduced ? 0.01 : 0.16, ease: EASE_EDITORIAL }}
                        className="w-full"
                      >
                        <p className="text-xs font-medium text-[var(--text-primary)]">
                          {isId ? 'Tiga bentuk, satu tujuan' : 'Three pieces, one lock'}
                        </p>
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {isId
                            ? 'Dua siku yang saling berhadapan dikunci oleh batu kunci terakota di tengah — tempat mahasiswa dan proyek kampus menyatu menjadi satu tim.'
                            : 'Two opposing brackets lock around a terracotta keystone at the center — symbolizing students and campus projects joining into one squad.'}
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
                    ? 'Tip: klik Tempa atau banner berulang kali untuk menaikkan multiplier'
                    : 'Tip: click Forge or the banner rapidly to build a combo multiplier'}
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
