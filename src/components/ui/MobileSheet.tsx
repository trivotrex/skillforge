'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { useLanguage } from '@/context/LanguageContext';

const openSheetStack: string[] = [];

interface MobileSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  variant?: 'bottom' | 'right';
  ariaLabel?: string;
  headerExtra?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  zIndexClass?: string;
}

export function MobileSheet({
  open,
  onClose,
  title,
  subtitle,
  variant = 'bottom',
  ariaLabel,
  headerExtra,
  footer,
  children,
  zIndexClass = 'z-[70]',
}: MobileSheetProps) {
  const sheetId = useId();
  const { reduced } = useMotionPreference();
  const { isId } = useLanguage();
  const panelRef = useRef<HTMLDivElement>(null);

  // Touch drag + velocity fling dismissal state (bottom variant only)
  const dragStartRef = useRef<{ y: number; time: number } | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!open) {
      setDragOffsetY(0);
      setIsDragging(false);
      dragStartRef.current = null;
      return;
    }

    if (!openSheetStack.includes(sheetId)) {
      openSheetStack.push(sheetId);
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (openSheetStack[openSheetStack.length - 1] !== sheetId) {
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    const focusTimer = window.setTimeout(() => {
      panelRef.current?.focus({ preventScroll: true });
    }, 20);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      const idx = openSheetStack.lastIndexOf(sheetId);
      if (idx !== -1) {
        openSheetStack.splice(idx, 1);
      }
      if (openSheetStack.length === 0) {
        document.body.style.overflow = previousOverflow;
      }
    };
  }, [open, onClose, sheetId]);

  if (!open || typeof document === 'undefined') return null;

  const isBottom = variant === 'bottom';

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (!isBottom || event.touches.length !== 1) return;
    dragStartRef.current = {
      y: event.touches[0].clientY,
      time: performance.now(),
    };
    setIsDragging(true);
  };

  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    if (!isBottom || !dragStartRef.current || event.touches.length !== 1) return;
    const deltaY = event.touches[0].clientY - dragStartRef.current.y;
    if (deltaY > 0) {
      setDragOffsetY(deltaY);
    }
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    if (!isBottom || !dragStartRef.current) return;
    const endY = event.changedTouches[0]?.clientY ?? dragStartRef.current.y;
    const deltaY = Math.max(0, endY - dragStartRef.current.y);
    const elapsed = Math.max(1, performance.now() - dragStartRef.current.time);
    const velocity = deltaY / elapsed; // px per ms
    const panelHeight = panelRef.current?.getBoundingClientRect().height ?? 420;

    dragStartRef.current = null;
    setIsDragging(false);

    // Fling dismissal: fast downward flick even on short distance, or dragged past 35% height
    if ((velocity > 0.55 && deltaY > 24) || deltaY > panelHeight * 0.35) {
      setDragOffsetY(0);
      onClose();
      return;
    }

    setDragOffsetY(0);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel || title || 'Panel'}
      className={`fixed inset-0 ${zIndexClass} flex ${
        isBottom ? 'items-end justify-center' : 'justify-end'
      } bg-black/55 backdrop-blur-[2px] ${reduced ? '' : 'animate-fadeIn'}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        style={
          isBottom && dragOffsetY > 0
            ? {
                transform: `translate3d(0, ${dragOffsetY}px, 0)`,
                transition: isDragging ? 'none' : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
              }
            : undefined
        }
        className={`flex flex-col border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl focus:outline-none ${
          isBottom
            ? `max-h-[90dvh] w-full max-w-lg rounded-t-3xl border-t ${reduced ? '' : 'animate-sheetUp'}`
            : `h-dvh w-[min(88vw,340px)] border-l ${reduced ? '' : 'animate-slideLeft'}`
        }`}
      >
        {isBottom && (
          <div
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="flex shrink-0 cursor-grab touch-none justify-center pt-3 pb-1.5 active:cursor-grabbing"
            aria-hidden="true"
          >
            <span className="h-1 w-10 rounded-full bg-[var(--border-strong)]" />
          </div>
        )}

        {(title || headerExtra) && (
          <div
            onTouchStart={isBottom ? handleTouchStart : undefined}
            onTouchMove={isBottom ? handleTouchMove : undefined}
            onTouchEnd={isBottom ? handleTouchEnd : undefined}
            className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3"
          >
            <div className="min-w-0 flex-1">
              {title && (
                <h2 className="truncate font-sans text-base font-semibold tracking-tight text-[var(--text-primary)]">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">{subtitle}</p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {headerExtra}
              <button
                type="button"
                onClick={onClose}
                aria-label={isId ? 'Tutup panel' : 'Close panel'}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] active:scale-[0.97]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        <div
          className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 ${
            !footer && isBottom ? 'pb-[max(1.25rem,env(safe-area-inset-bottom))]' : ''
          }`}
        >
          {children}
        </div>

        {footer && (
          <div className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
