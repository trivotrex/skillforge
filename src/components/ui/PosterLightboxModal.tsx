'use client';

import React, { useEffect, useRef } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { useLanguage } from '@/context/LanguageContext';

interface PosterLightboxModalProps {
  isOpen: boolean;
  src: string;
  alt: string;
  title?: string;
  onClose: () => void;
}

/**
 * Full-screen click-to-zoom lightbox for vertical/portrait project posters.
 * Preserves natural aspect ratio via `object-contain` so fine flyer text stays readable.
 */
export function PosterLightboxModal({
  isOpen,
  src,
  alt,
  title,
  onClose,
}: PosterLightboxModalProps) {
  const { isId } = useLanguage();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !src) return null;

  return (
    <ModalPortal>
      <div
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
              {isId ? 'Tekan Esc atau klik di luar untuk menutup' : 'Press Esc or click outside to close'}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <a
              href={src}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#efe9de]/20 bg-[#1c1a18] px-3 text-xs font-medium text-[#efe9de] transition-colors hover:border-[#efe9de]/40 hover:bg-[#262421]"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{isId ? 'Buka asli' : 'Open original'}</span>
            </a>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label={isId ? 'Tutup pratinjau poster' : 'Close poster preview'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#efe9de]/20 bg-[#1c1a18] text-[#efe9de] transition-colors hover:border-[#efe9de]/40 hover:bg-[#262421] focus-visible:outline-2 focus-visible:outline-[var(--sf-action)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          className="animate-scaleUp flex max-h-[82vh] max-w-[92vw] items-center justify-center overflow-hidden rounded-lg border border-[#efe9de]/14 bg-[#141311] p-2 sm:p-3"
          onClick={(event) => event.stopPropagation()}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            className="max-h-[78vh] max-w-[88vw] rounded object-contain"
          />
        </div>
      </div>
    </ModalPortal>
  );
}
