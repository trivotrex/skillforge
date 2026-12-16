'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { Download, ExternalLink, QrCode, X, ZoomIn, ZoomOut } from 'lucide-react';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { ExternalLinkConfirmModal } from '@/components/ui/ExternalLinkConfirmModal';
import { detectPosterQr, sanitizeExternalUrl, type DetectedPosterQr } from '@/lib/posterQr';
import { useLanguage } from '@/context/LanguageContext';

const MIN_LIGHTBOX_SCALE = 0.5;
const MAX_LIGHTBOX_SCALE = 3;
const SCALE_STEP = 0.25;

interface PosterLightboxModalProps {
  isOpen: boolean;
  src: string;
  alt: string;
  title?: string;
  /** Optional fallback registration/CTA URL shown as a "Register Now" button if no QR code is detected in the poster. */
  fallbackUrl?: string | null;
  fallbackLabel?: string | null;
  onClose: () => void;
}

/**
 * Full-screen click-to-zoom lightbox for vertical/portrait project posters.
 * Supports continuous zoom-out (50%) and zoom-in (up to 300%) via toolbar buttons,
 * mouse wheel, click, and keyboard shortcuts (+ / - / 0 / Esc).
 */
export function PosterLightboxModal({
  isOpen,
  src,
  alt,
  title,
  fallbackUrl,
  fallbackLabel,
  onClose,
}: PosterLightboxModalProps) {
  const { isId } = useLanguage();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const lightboxDialogRef = useFocusTrap<HTMLDivElement>(isOpen, onClose);
  const [scale, setScale] = useState(1);
  const [detectedQr, setDetectedQr] = useState<DetectedPosterQr | null>(null);
  const [scanComplete, setScanComplete] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    url: string;
    label: string;
    twoStep: boolean;
    source: 'qr' | 'cta';
  } | null>(null);

  useEffect(() => {
    if (!isOpen || !src) return;
    let active = true;
    setDetectedQr(null);
    setScanComplete(false);
    detectPosterQr(src).then((result) => {
      if (!active) return;
      setDetectedQr(result);
      setScanComplete(true);
    });
    return () => {
      active = false;
    };
  }, [isOpen, src]);

  const adjustScale = useCallback((next: number) => {
    const clamped = Math.min(MAX_LIGHTBOX_SCALE, Math.max(MIN_LIGHTBOX_SCALE, Number(next.toFixed(2))));
    setScale(clamped);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setScale(1);
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        setScale((prev) => Math.min(MAX_LIGHTBOX_SCALE, Number((prev + SCALE_STEP).toFixed(2))));
      } else if (event.key === '-') {
        event.preventDefault();
        setScale((prev) => Math.max(MIN_LIGHTBOX_SCALE, Number((prev - SCALE_STEP).toFixed(2))));
      } else if (event.key === '0') {
        event.preventDefault();
        setScale(1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !src) return null;

  const isMagnified = scale > 1;
  const safeFallbackUrl = sanitizeExternalUrl(fallbackUrl);
  const resolvedFallbackLabel =
    fallbackLabel?.trim() || (isId ? 'Daftar Sekarang' : 'Register Now');

  return (
    <ModalPortal>
      <div
        ref={lightboxDialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title || alt}
        data-lenis-prevent=""
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
        className="animate-fadeIn fixed inset-0 z-[220] flex flex-col items-center justify-center bg-[#0f0e0d]/92 p-4 backdrop-blur-sm sm:p-6"
      >
        <div className="mb-3 flex w-full max-w-4xl items-center justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <p className="truncate text-sm font-medium text-[#efe9de]">
                {title}
              </p>
            )}
            <p className="text-xs text-[#aaa398]">
              {isId
                ? 'Gulir atau gunakan +/- untuk zoom · Klik persentase untuk reset · Esc untuk menutup'
                : 'Scroll or press +/- to zoom · Click percentage to reset · Esc to close'}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div className="inline-flex h-9 items-center rounded-md border border-[#efe9de]/20 bg-[#1c1a18] p-0.5 text-[#efe9de]">
              <button
                type="button"
                disabled={scale <= MIN_LIGHTBOX_SCALE}
                onClick={() => adjustScale(scale - SCALE_STEP)}
                aria-label={isId ? 'Perkecil poster' : 'Zoom out poster'}
                className="inline-flex h-8 w-8 items-center justify-center rounded transition-colors hover:bg-[#262421] disabled:opacity-35 cursor-pointer"
              >
                <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setScale(1)}
                title={isId ? 'Reset ke 100%' : 'Reset to 100%'}
                className="min-w-[46px] px-1.5 font-mono text-xs tabular-nums text-[#efe9de] transition-colors hover:text-[var(--sf-foreground)] cursor-pointer"
              >
                {Math.round(scale * 100)}%
              </button>
              <button
                type="button"
                disabled={scale >= MAX_LIGHTBOX_SCALE}
                onClick={() => adjustScale(scale + SCALE_STEP)}
                aria-label={isId ? 'Perbesar poster' : 'Zoom in poster'}
                className="inline-flex h-8 w-8 items-center justify-center rounded transition-colors hover:bg-[#262421] disabled:opacity-35 cursor-pointer"
              >
                <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            {detectedQr ? (
              <button
                type="button"
                onClick={() =>
                  setConfirmState({
                    url: detectedQr.url,
                    label: title || alt,
                    twoStep: true,
                    source: 'qr',
                  })
                }
                className="sf-btn-primary inline-flex h-9 items-center gap-1.5 px-3 text-xs font-semibold cursor-pointer"
              >
                <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isId ? 'Buka QR' : 'Open QR'}</span>
              </button>
            ) : scanComplete && safeFallbackUrl ? (
              <button
                type="button"
                onClick={() =>
                  setConfirmState({
                    url: safeFallbackUrl,
                    label: resolvedFallbackLabel,
                    twoStep: false,
                    source: 'cta',
                  })
                }
                className="sf-btn-primary inline-flex h-9 items-center gap-1.5 px-3 text-xs font-semibold cursor-pointer"
              >
                <span>{resolvedFallbackLabel}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
            <a
              href={src}
              download
              target="_blank"
              rel="noreferrer"
              aria-label={isId ? 'Unduh poster' : 'Download poster'}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#efe9de]/20 bg-[#1c1a18] px-3 text-xs font-medium text-[#efe9de] transition-colors hover:border-[#efe9de]/40 hover:bg-[#262421]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{isId ? 'Unduh' : 'Download'}</span>
            </a>
            <a
              href={src}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#efe9de]/20 bg-[#1c1a18] px-3 text-xs font-medium text-[#efe9de] transition-colors hover:border-[#efe9de]/40 hover:bg-[#262421]"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">{isId ? 'Buka asli' : 'Open original'}</span>
            </a>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label={isId ? 'Tutup pratinjau poster' : 'Close poster preview'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#efe9de]/20 bg-[#1c1a18] text-[#efe9de] transition-colors hover:border-[#efe9de]/40 hover:bg-[#262421] focus-visible:outline-2 focus-visible:outline-[var(--sf-action)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          onWheel={(event) => {
            event.preventDefault();
            const delta = event.deltaY < 0 ? SCALE_STEP : -SCALE_STEP;
            adjustScale(scale + delta);
          }}
          className={`animate-scaleUp max-h-[82vh] max-w-[92vw] rounded-lg border border-[#efe9de]/14 bg-[#141311] p-2 sm:p-3 ${
            isMagnified
              ? 'overflow-auto'
              : 'flex items-center justify-center overflow-hidden'
          }`}
          onClick={(event) => event.stopPropagation()}
        >
          <div className="relative inline-block">
            <Image
              src={src}
              alt={alt}
              width={900}
              height={1200}
              unoptimized
              onClick={() => setScale((prev) => (prev === 1 ? 1.75 : 1))}
              style={
                isMagnified
                  ? { width: `${Math.round(scale * 72)}vh`, maxWidth: 'none' }
                  : {
                      maxHeight: `${Math.round(78 * scale)}vh`,
                      maxWidth: `${Math.round(88 * scale)}vw`,
                    }
              }
              className={`block rounded object-contain transition-[width,max-height,max-width] duration-150 ${
                isMagnified ? 'cursor-zoom-out' : 'cursor-zoom-in'
              }`}
            />
            {detectedQr && (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setConfirmState({
                    url: detectedQr.url,
                    label: title || alt,
                    twoStep: true,
                    source: 'qr',
                  });
                }}
                style={{
                  left: `${detectedQr.box.leftPct}%`,
                  top: `${detectedQr.box.topPct}%`,
                  width: `${detectedQr.box.widthPct}%`,
                  height: `${detectedQr.box.heightPct}%`,
                }}
                title={
                  isId
                    ? 'Klik QR untuk membuka tautan (konfirmasi 2 langkah)'
                    : 'Click QR code to open link (2-step confirmation)'
                }
                className="absolute z-10 rounded-sm border-2 border-[var(--sf-action)] bg-[var(--sf-action-bg)]/20 shadow-[0_0_0_2px_rgba(255,255,255,0.9)] transition-[background-color,border-color,opacity] duration-150 hover:bg-[var(--sf-action-bg)]/30 cursor-pointer"
              >
                <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-[var(--sf-action-bg)] px-1.5 py-0.5 text-xs font-semibold text-[var(--sf-foreground)] shadow">
                  {isId ? 'Klik QR' : 'Click QR'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      <ExternalLinkConfirmModal
        isOpen={Boolean(confirmState)}
        url={confirmState?.url ?? null}
        label={confirmState?.label}
        twoStep={confirmState?.twoStep}
        source={confirmState?.source}
        onClose={() => setConfirmState(null)}
      />
    </ModalPortal>
  );
}
