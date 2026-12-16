'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { ExternalLink, Maximize2, QrCode } from 'lucide-react';
import { detectPosterQr, sanitizeExternalUrl, type DetectedPosterQr } from '@/lib/posterQr';
import { ExternalLinkConfirmModal } from '@/components/ui/ExternalLinkConfirmModal';
import { useLanguage } from '@/context/LanguageContext';

interface InteractivePosterFrameProps {
  src: string;
  alt: string;
  title?: string;
  /** Optional fallback URL (e.g. competition registration_url or project cta_url) used for "Register Now" when no QR code is found. */
  fallbackUrl?: string | null;
  /** Optional custom button text for the fallback CTA (defaults to "Register Now" / "Daftar Sekarang"). */
  fallbackLabel?: string | null;
  /** Max height CSS class for the poster image, e.g. 'max-h-[460px]' or 'max-h-56'. */
  imgClassName?: string;
  /** Optional container class overrides. */
  className?: string;
  /** Opens the full-screen lightbox when clicking outside the QR hotspot. */
  onOpenLightbox?: () => void;
  /** Whether to show the fallback Register Now bar below the poster when no QR is found. */
  showFallbackBar?: boolean;
}

export function InteractivePosterFrame({
  src,
  alt,
  title,
  fallbackUrl,
  fallbackLabel,
  imgClassName = 'max-h-[460px]',
  className = '',
  onOpenLightbox,
  showFallbackBar = true,
}: InteractivePosterFrameProps) {
  const { isId } = useLanguage();
  const [detectedQr, setDetectedQr] = useState<DetectedPosterQr | null>(null);
  const [scanComplete, setScanComplete] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    url: string;
    label: string;
    twoStep: boolean;
    source: 'qr' | 'cta';
  } | null>(null);

  useEffect(() => {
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
  }, [src]);

  const safeFallbackUrl = sanitizeExternalUrl(fallbackUrl);
  const resolvedFallbackLabel =
    fallbackLabel?.trim() || (isId ? 'Daftar Sekarang' : 'Register Now');

  return (
    <div className={`space-y-2 ${className}`}>
      <div
        role={onOpenLightbox ? 'button' : undefined}
        tabIndex={onOpenLightbox ? 0 : undefined}
        onClick={() => onOpenLightbox?.()}
        onKeyDown={(e) => {
          if (onOpenLightbox && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onOpenLightbox();
          }
        }}
        aria-label={
          onOpenLightbox
            ? isId
              ? `Perbesar poster ${title || alt}`
              : `Zoom in on ${title || alt}`
            : undefined
        }
        className={`group relative flex w-full flex-col items-center justify-center overflow-hidden rounded-lg border border-[var(--sf-border-strong)] bg-[var(--sf-surface-subtle)] p-2 transition-colors hover:border-[var(--sf-action)] ${
          onOpenLightbox ? 'cursor-zoom-in' : ''
        }`}
      >
        <div className="relative inline-block max-w-full">
          <Image
            src={src}
            alt={alt}
            width={600}
            height={800}
            loading="lazy"
            className={`block h-auto w-auto max-w-full rounded object-contain ${imgClassName}`}
          />

          {detectedQr && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setConfirmState({
                  url: detectedQr.url,
                  label: isId
                    ? `QR Poster · ${title || alt}`
                    : `Poster QR · ${title || alt}`,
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
              aria-label={
                isId
                  ? `Buka tautan QR dari poster ${title || alt}`
                  : `Open QR link from ${title || alt}`
              }
              className="group/qr absolute z-10 rounded-sm border-2 border-[var(--sf-action)] bg-[var(--sf-action-bg)]/15 shadow-[0_0_0_2px_rgba(255,255,255,0.85)] transition-[background-color,border-color,opacity] duration-150 hover:bg-[var(--sf-action-bg)]/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sf-action)] cursor-pointer"
            >
              <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-[var(--sf-action-bg)] px-1.5 py-0.5 text-xs font-semibold text-[var(--sf-foreground)] shadow-sm">
                {isId ? 'Klik QR' : 'Click QR'}
              </span>
            </button>
          )}
        </div>

        <div className="mt-2 flex w-full flex-wrap items-center justify-between gap-2 px-1 text-xs font-medium text-[var(--sf-text-muted)]">
          {detectedQr ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setConfirmState({
                  url: detectedQr.url,
                  label: isId
                    ? `QR Poster · ${title || alt}`
                    : `Poster QR · ${title || alt}`,
                  twoStep: true,
                  source: 'qr',
                });
              }}
              className="inline-flex items-center gap-1 rounded bg-[var(--sf-action-bg)]/12 px-2 py-0.5 text-xs font-semibold text-[var(--sf-action)] transition-colors hover:bg-[var(--sf-action-bg)]/20 cursor-pointer"
            >
              <QrCode className="h-3 w-3" aria-hidden="true" />
              {isId ? 'QR terdeteksi — Klik untuk buka' : 'QR detected — Click to open'}
            </button>
          ) : (
            <span className="inline-flex items-center gap-1">
              <Maximize2 className="h-3 w-3" aria-hidden="true" />
              {isId ? 'Klik poster untuk perbesar' : 'Click poster to zoom'}
            </span>
          )}

          {onOpenLightbox && (
            <span className="text-xs text-[var(--sf-text-muted)] group-hover:text-[var(--sf-foreground)]">
              {isId ? 'Layar penuh' : 'Full-screen'}
            </span>
          )}
        </div>
      </div>

      {/* Fallback "Register Now" button when no QR code is detected in the poster */}
      {showFallbackBar && scanComplete && !detectedQr && safeFallbackUrl && (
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
          className="sf-btn-primary flex h-10 w-full items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer"
        >
          <span>{resolvedFallbackLabel}</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}

      <ExternalLinkConfirmModal
        isOpen={Boolean(confirmState)}
        url={confirmState?.url ?? null}
        label={confirmState?.label}
        twoStep={confirmState?.twoStep}
        source={confirmState?.source}
        onClose={() => setConfirmState(null)}
      />
    </div>
  );
}
