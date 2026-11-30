'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Layers, RotateCcw, X } from 'lucide-react';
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

export function LogoStoryModal({ open, originRect, onClose }: LogoStoryModalProps) {
  const { language } = useLanguage();
  const { reduced } = useMotionPreference();
  const isId = language === 'id';

  const dialogRef = useRef<HTMLDivElement>(null);
  const [activePart, setActivePart] = useState<LogoPartId | null>(null);
  const [exploded, setExploded] = useState(false);
  const [replayTick, setReplayTick] = useState(0);

  useEffect(() => {
    if (!open) return;
    setActivePart(null);
    setExploded(false);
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
    };
  }, [open, onClose]);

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
              title: 'Siku kiri atas — Talenta mahasiswa',
              body: 'Mahasiswa terverifikasi kampus yang membawa keahlian spesifik untuk mulai membangun bersama.',
              swatch: 'var(--text-primary)',
            },
            {
              id: 'lower' as LogoPartId,
              index: '02',
              title: 'Siku kanan bawah — Proyek & peran terbuka',
              body: 'Hackathon, riset tugas akhir, dan inisiatif kampus yang membutuhkan rekan satu tim yang tepat.',
              swatch: 'var(--text-primary)',
            },
            {
              id: 'keystone' as LogoPartId,
              index: '03',
              title: 'Batu kunci terakota — Titik tempa',
              body: 'Pusat persegi yang mengunci kedua sisi menjadi satu tim utuh saat keterampilan saling melengkapi.',
              swatch: 'var(--sf-action)',
            },
          ]
        : [
            {
              id: 'upper' as LogoPartId,
              index: '01',
              title: 'Upper bracket — Student builders',
              body: 'Verified university students stepping forward with distinct technical and creative skills.',
              swatch: 'var(--text-primary)',
            },
            {
              id: 'lower' as LogoPartId,
              index: '02',
              title: 'Lower bracket — Campus projects',
              body: 'Hackathons, capstones, and student-led ventures with open roles ready for the right fit.',
              swatch: 'var(--text-primary)',
            },
            {
              id: 'keystone' as LogoPartId,
              index: '03',
              title: 'Terracotta keystone — The forge',
              body: 'The center square that locks both brackets together where complementary skills become a squad.',
              swatch: 'var(--sf-action)',
            },
          ],
    [isId]
  );

  const upperOffset = exploded ? -3.2 : activePart === 'upper' ? -1.8 : 0;
  const lowerOffset = exploded ? 3.2 : activePart === 'lower' ? 1.8 : 0;
  const keystoneScale = activePart === 'keystone' ? 1.16 : exploded ? 1.06 : 1;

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
              transition={{ duration: reduced ? 0.01 : 0.42, ease: EASE_EDITORIAL }}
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
                      ? 'Dua siku yang saling mengunci di sekitar satu batu kunci terakota'
                      : 'Two interlocking brackets joined around a terracotta keystone'}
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

              {/* Body: Specimen Stage + Editorial Breakdown */}
              <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-[220px_1fr] md:items-center">
                {/* Architectural 32x32 Specimen Canvas */}
                <div className="flex flex-col items-center gap-3">
                  <div className="relative flex aspect-square w-full max-w-[220px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-6">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-2.5 font-mono text-[10px] tabular-nums text-[var(--text-muted)]"
                    >
                      32 × 32
                    </span>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-2.5 right-3 font-mono text-[10px] tabular-nums text-[var(--text-muted)]"
                    >
                      {exploded
                        ? isId
                          ? 'Terurai'
                          : 'Exploded'
                        : isId
                          ? 'Terkunci'
                          : 'Locked'}
                    </span>

                    <svg
                      key={replayTick}
                      width={144}
                      height={144}
                      viewBox="0 0 32 32"
                      fill="none"
                      role="img"
                      aria-label="SkillForge mark geometry"
                      className="overflow-visible"
                    >
                      {/* Quiet architectural grid */}
                      <g stroke="var(--border-subtle)" strokeWidth="0.35">
                        <line x1="4" y1="4" x2="28" y2="4" />
                        <line x1="4" y1="16" x2="28" y2="16" strokeDasharray="1 1.5" />
                        <line x1="4" y1="28" x2="28" y2="28" />
                        <line x1="4" y1="4" x2="4" y2="28" />
                        <line x1="16" y1="4" x2="16" y2="28" strokeDasharray="1 1.5" />
                        <line x1="28" y1="4" x2="28" y2="28" />
                      </g>

                      {/* 01 · Top-left bracket */}
                      <motion.path
                        d="M6 4H18A1 1 0 0 1 19 5V9A1 1 0 0 1 18 10H11.5A1.5 1.5 0 0 0 10 11.5V18A1 1 0 0 1 9 19H5A1 1 0 0 1 4 18V6A2 2 0 0 1 6 4Z"
                        fill="var(--text-primary)"
                        initial={reduced ? false : { opacity: 0, x: -5, y: -5 }}
                        animate={{
                          opacity: partOpacity('upper'),
                          x: upperOffset,
                          y: upperOffset,
                        }}
                        transition={{ duration: reduced ? 0.01 : 0.44, ease: EASE_EDITORIAL }}
                        onMouseEnter={() => setActivePart('upper')}
                        onMouseLeave={() => setActivePart(null)}
                        className="cursor-pointer"
                      />

                      {/* 02 · Bottom-right bracket */}
                      <motion.path
                        d="M26 28H14A1 1 0 0 1 13 27V23A1 1 0 0 1 14 22H20.5A1.5 1.5 0 0 0 22 20.5V14A1 1 0 0 1 23 13H27A1 1 0 0 1 28 14V26A2 2 0 0 1 26 28Z"
                        fill="var(--text-primary)"
                        initial={reduced ? false : { opacity: 0, x: 5, y: 5 }}
                        animate={{
                          opacity: partOpacity('lower'),
                          x: lowerOffset,
                          y: lowerOffset,
                        }}
                        transition={{
                          duration: reduced ? 0.01 : 0.44,
                          delay: reduced || exploded || activePart !== null ? 0 : 0.08,
                          ease: EASE_EDITORIAL,
                        }}
                        onMouseEnter={() => setActivePart('lower')}
                        onMouseLeave={() => setActivePart(null)}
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
                        initial={reduced ? false : { opacity: 0, scale: 0.25 }}
                        animate={{
                          opacity: partOpacity('keystone'),
                          scale: keystoneScale,
                        }}
                        transition={{
                          duration: reduced ? 0.01 : 0.36,
                          delay: reduced || exploded || activePart !== null ? 0 : 0.2,
                          ease: EASE_EDITORIAL,
                        }}
                        onMouseEnter={() => setActivePart('keystone')}
                        onMouseLeave={() => setActivePart(null)}
                        className="cursor-pointer"
                      />
                    </svg>
                  </div>

                  {/* Specimen controls */}
                  <div className="flex w-full max-w-[220px] items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setExploded(false);
                        setActivePart(null);
                        setReplayTick((prev) => prev + 1);
                      }}
                      className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isId ? 'Ulangi' : 'Replay'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setExploded((prev) => !prev)}
                      aria-pressed={exploded}
                      className={`inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                        exploded
                          ? 'border-[var(--sf-action)]/45 bg-[var(--sf-action)]/10 text-[var(--sf-action)]'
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
                    </button>
                  </div>
                </div>

                {/* Interactive Breakdown List */}
                <div className="space-y-2">
                  {parts.map((part) => {
                    const isFocused = activePart === part.id;
                    return (
                      <button
                        key={part.id}
                        type="button"
                        onMouseEnter={() => setActivePart(part.id)}
                        onMouseLeave={() => setActivePart(null)}
                        onFocus={() => setActivePart(part.id)}
                        onBlur={() => setActivePart(null)}
                        onClick={() =>
                          setActivePart((curr) => (curr === part.id ? null : part.id))
                        }
                        className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                          isFocused
                            ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-inset)]/60 hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div className="mt-0.5 flex shrink-0 items-center gap-2">
                          <span className="font-mono text-[11px] font-medium tabular-nums text-[var(--text-muted)]">
                            {part.index}
                          </span>
                          <span
                            aria-hidden="true"
                            className="h-2.5 w-2.5 rounded-[3px]"
                            style={{ backgroundColor: part.swatch }}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium leading-snug text-[var(--text-primary)]">
                            {part.title}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {part.body}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between gap-4 border-t border-[var(--border-subtle)] bg-[var(--bg-inset)]/50 px-6 py-3 text-xs text-[var(--text-muted)]">
                <span>
                  {isId
                    ? 'Arahkan kursor ke setiap bagian untuk menyorot bentuknya'
                    : 'Hover or select any part to inspect its geometry'}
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
