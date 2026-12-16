'use client';

import React, { useEffect, useState } from 'react';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import {
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  Lock,
  QrCode,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { useLanguage } from '@/context/LanguageContext';

interface ExternalLinkConfirmModalProps {
  isOpen: boolean;
  url: string | null;
  label?: string;
  /** When true (e.g. QR codes scanned from posters), requires an explicit 2-step confirmation before opening. */
  twoStep?: boolean;
  source?: 'qr' | 'cta';
  onClose: () => void;
}

function parseDisplayUrl(rawUrl: string): {
  host: string;
  protocol: string;
  isHttps: boolean;
  full: string;
} {
  try {
    const parsed = new URL(rawUrl);
    return {
      host: parsed.hostname,
      protocol: parsed.protocol.replace(':', '').toUpperCase(),
      isHttps: parsed.protocol === 'https:',
      full: parsed.toString(),
    };
  } catch {
    return {
      host: rawUrl,
      protocol: 'HTTP',
      isHttps: false,
      full: rawUrl,
    };
  }
}

export function ExternalLinkConfirmModal({
  isOpen,
  url,
  label,
  twoStep = false,
  source = 'cta',
  onClose,
}: ExternalLinkConfirmModalProps) {
  const { isId } = useLanguage();
  const [step, setStep] = useState<1 | 2>(1);
  const confirmDialogRef = useFocusTrap<HTMLDivElement>(isOpen && Boolean(url), onClose);

  useEffect(() => {
    if (isOpen) {
      setStep(1);
    }
  }, [isOpen, url]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !url) return null;

  const info = parseDisplayUrl(url);
  const isQr = source === 'qr';
  const needsStepTwo = twoStep && step === 1;

  const handleOpenSite = () => {
    window.open(info.full, '_blank', 'noopener,noreferrer');
    onClose();
  };

  return (
    <ModalPortal>
      <div
        ref={confirmDialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={isId ? 'Konfirmasi Tautan Eksternal' : 'Confirm External Link'}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="animate-fadeIn fixed inset-0 z-[240] flex items-center justify-center bg-[#0f0e0d]/75 p-4 backdrop-blur-sm"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-xl border border-[var(--sf-border-strong)] bg-[var(--sf-surface)] p-5 shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                  isQr
                    ? 'border-[var(--sf-action)]/35 bg-[var(--sf-action-bg)]/10 text-[var(--sf-action)]'
                    : 'border-[var(--sf-border-strong)] bg-[var(--sf-surface-subtle)] text-[var(--sf-foreground)]'
                }`}
              >
                {isQr ? (
                  <QrCode className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                )}
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[var(--sf-foreground)]">
                  {isQr
                    ? isId
                      ? 'Konfirmasi Tautan QR Poster'
                      : 'Confirm Poster QR Link'
                    : isId
                      ? 'Kamu akan meninggalkan SkillForge'
                      : 'You are leaving SkillForge'}
                </h2>
                <p className="text-xs text-[var(--sf-text-muted)]">
                  {twoStep
                    ? isId
                      ? `Konfirmasi 2 langkah · Langkah ${step} dari 2`
                      : `2-step safety check · Step ${step} of 2`
                    : isId
                      ? 'Pastikan alamat situs tujuan sudah benar'
                      : 'Verify the destination website before opening'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={isId ? 'Tutup' : 'Close'}
              className="rounded-md p-1 text-[var(--sf-text-muted)] transition-colors hover:bg-[var(--sf-surface-subtle)] hover:text-[var(--sf-foreground)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Step progress indicator for 2-step QR flow */}
          {twoStep && (
            <div className="mt-3.5 grid grid-cols-2 gap-2">
              <div
                className={`h-1.5 rounded-full transition-colors ${
                  step >= 1 ? 'bg-[var(--sf-action-bg)]' : 'bg-[var(--sf-border)]'
                }`}
              />
              <div
                className={`h-1.5 rounded-full transition-colors ${
                  step >= 2 ? 'bg-[var(--sf-action-bg)]' : 'bg-[var(--sf-border)]'
                }`}
              />
            </div>
          )}

          {/* Destination preview box */}
          <div className="mt-4 space-y-2 rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] p-3.5">
            {label && (
              <p className="text-xs font-medium text-[var(--sf-text-muted)]">
                {isId ? 'Aksi:' : 'Action:'}{' '}
                <span className="font-semibold text-[var(--sf-foreground)]">{label}</span>
              </p>
            )}
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-mono text-sm font-semibold text-[var(--sf-foreground)]">
                {info.host}
              </span>
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-xs font-semibold ${
                  info.isHttps
                    ? 'bg-[var(--sf-emerald)]/15 text-[var(--sf-emerald-soft)]'
                    : 'bg-amber-500/15 text-amber-700 dark:text-[var(--sf-amber)]'
                }`}
              >
                {info.isHttps ? (
                  <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                )}
                {info.protocol}
              </span>
            </div>
            <p className="break-all font-mono text-xs leading-relaxed text-[var(--sf-text-muted)]">
              {info.full}
            </p>
          </div>

          {/* Safety notice */}
          <div className="mt-3 flex items-start gap-2 rounded-md border border-[var(--sf-border)] bg-[var(--sf-canvas)] px-3 py-2.5 text-xs text-[var(--sf-text-muted)]">
            <ShieldCheck
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sf-action)]"
              aria-hidden="true"
            />
            <span>
              {needsStepTwo
                ? isId
                  ? 'QR ini dipindai otomatis dari gambar poster. Pastikan domain di atas benar-benar milik panitia/penyelenggara resmi sebelum melanjutkan.'
                  : 'This QR code was scanned directly from the poster image. Check that the domain above belongs to the official organizer before continuing.'
                : twoStep
                  ? isId
                    ? 'Konfirmasi akhir: klik tombol di bawah untuk membuka tautan di tab baru. Jangan pernah memasukkan kata sandi akun kampusmu di situs tak dikenal.'
                    : 'Final confirmation: click below to open this destination in a new tab. Never enter your campus password on untrusted sites.'
                  : isId
                    ? 'Tautan ini ditambahkan oleh pembuat proyek/penyelenggara. Pastikan kamu mengenali domain tujuan sebelum memasukkan data pribadi.'
                    : 'This link was provided by the project creator or organizer. Make sure you trust the destination domain before sharing personal details.'}
            </span>
          </div>

          {/* Actions */}
          <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="sf-btn-secondary h-9 px-3.5 text-xs cursor-pointer"
            >
              {isId ? 'Batal' : 'Cancel'}
            </button>

            {needsStepTwo ? (
              <button
                type="button"
                onClick={() => setStep(2)}
                className="sf-btn-primary inline-flex h-9 items-center gap-1.5 px-4 text-xs font-semibold cursor-pointer"
              >
                {isId ? 'Saya Kenali Situs Ini · Lanjut (1/2)' : 'I Recognize This Site · Continue (1/2)'}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleOpenSite}
                className="sf-btn-primary inline-flex h-9 items-center gap-1.5 px-4 text-xs font-semibold cursor-pointer"
              >
                {twoStep
                  ? isId
                    ? 'Buka Situs Sekarang (2/2)'
                    : 'Open Website Now (2/2)'
                  : isId
                    ? 'Buka Situs Tujuan'
                    : 'Open Destination Site'}
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
