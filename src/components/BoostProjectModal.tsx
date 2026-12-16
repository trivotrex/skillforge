'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import {
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  QrCode,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import { formatIdr } from '@/lib/pricing';
import { getLocalizedPricingItem, getLocaleTag } from '@/lib/i18n';
import { isProjectBoosted } from '@/lib/subscription';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '@/context/AuthContext';
import { useLanguage, type AppLanguage } from '@/context/LanguageContext';
import { SpotlightCard } from '@/components/react-bits/SpotlightCard';
import { LivePulseDot } from '@/components/ui/uiverse-micro';
import { supabase } from '@/lib/supabaseClient';

export interface BoostProjectTarget {
  id: string;
  title: string;
  is_boosted?: boolean;
  boosted_until?: string | null;
}

interface BoostProjectModalProps {
  project: BoostProjectTarget | null;
  isOpen?: boolean;
  onClose: () => void;
  onBoosted?: (boostedUntil?: string | null) => void;
}

interface QrisCheckout {
  order_id: string;
  invoice: string;
  amount_idr: number;
  final_amount_idr: number;
  payment_url: string | null;
  qr_string: string | null;
  expires_at: string;
}

interface BoostStatusResponse {
  status?: string;
  boosted_until?: string | null;
}

const BOOST_BENEFITS_EN = [
  'Pinned at the top of Explore & Opportunities above standard and Pro posts for 7 days',
  'Amber "Boosted" badge + highlighted border on project cards and the inspector panel',
  'Stackable duration — extending an active boost adds 7 extra days onto your expiry',
];

const BOOST_BENEFITS_ID = [
  'Disematkan di paling atas Jelajahi & Peluang di atas postingan standar dan Pro selama 7 hari',
  'Lencana kuning "Disorot" + bingkai sorotan pada kartu proyek dan panel inspektur',
  'Durasi dapat ditumpuk — memperpanjang sorotan aktif menambah 7 hari ekstra dari masa berlaku',
];

function formatCountdown(seconds: number): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return [hours, minutes, secs].map((value) => String(value).padStart(2, '0')).join(':');
}

function directQrImageUrl(qrString: string | null): string | null {
  if (!qrString) return null;
  if (/^https?:\/\//i.test(qrString)) return qrString;
  if (/^data:image\//i.test(qrString)) return qrString;
  if (qrString.startsWith('/')) {
    return `https://www.bayar.gg${qrString}`;
  }
  return null;
}

function formatBoostExpiry(iso: string | null | undefined, language: AppLanguage): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(getLocaleTag(language), {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function BoostProjectModal({
  project,
  isOpen,
  onClose,
  onBoosted,
}: BoostProjectModalProps) {
  const open = (isOpen ?? Boolean(project)) && Boolean(project);
  const { isAdmin } = useAuth();
  const { language, isId } = useLanguage();
  const { notify } = useToast();
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<QrisCheckout | null>(null);
  const [step, setStep] = useState<'summary' | 'qris' | 'paid'>('summary');
  const [paymentStatus, setPaymentStatus] = useState<string>('pending');
  const [boostedUntil, setBoostedUntil] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [localQrDataUrl, setLocalQrDataUrl] = useState<string | null>(null);
  const [isRenderingQr, setIsRenderingQr] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(Boolean(isOpen ?? true), onClose, dialogRef);
  const lastTargetKeyRef = useRef<string | null>(null);
  const paidNotifiedRef = useRef(false);
  const notifyRef = useRef(notify);
  const onBoostedRef = useRef(onBoosted);
  const refreshRef = useRef<() => Promise<void>>(async () => undefined);

  useEffect(() => {
    notifyRef.current = notify;
  }, [notify]);

  useEffect(() => {
    onBoostedRef.current = onBoosted;
  }, [onBoosted]);

  useEffect(() => {
    if (!open || !project) {
      lastTargetKeyRef.current = null;
      return;
    }
    const targetKey = `${project.id}:${project.boosted_until ?? ''}`;
    if (lastTargetKeyRef.current === targetKey) return;
    lastTargetKeyRef.current = targetKey;

    paidNotifiedRef.current = false;
    setConsentAccepted(false);
    setIsProcessing(false);
    setIsChecking(false);
    setError(null);
    setCheckout(null);
    setStep('summary');
    setPaymentStatus('pending');
    setBoostedUntil(project.boosted_until ?? null);
    setNow(Date.now());
  }, [open, project]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    dialogRef.current?.focus();
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (step !== 'qris') return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [step]);

  useEffect(() => {
    if (step !== 'qris' || !checkout?.qr_string) {
      setLocalQrDataUrl(null);
      setIsRenderingQr(false);
      return;
    }

    const direct = directQrImageUrl(checkout.qr_string);
    if (direct) {
      setLocalQrDataUrl(direct);
      setIsRenderingQr(false);
      return;
    }

    let cancelled = false;
    setIsRenderingQr(true);
    QRCode.toDataURL(checkout.qr_string, {
      width: 256,
      margin: 2,
      color: { dark: '#181820', light: '#FFFFFF' },
    })
      .then((dataUrl) => {
        if (!cancelled) setLocalQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setLocalQrDataUrl(null);
      })
      .finally(() => {
        if (!cancelled) setIsRenderingQr(false);
      });

    return () => {
      cancelled = true;
    };
  }, [step, checkout?.qr_string]);

  const catalog = getLocalizedPricingItem('projectBoost', language);
  const secondsLeft = checkout
    ? Math.max(0, Math.floor((new Date(checkout.expires_at).getTime() - now) / 1000))
    : 0;
  const isExpired = step === 'qris' && secondsLeft <= 0;

  useEffect(() => {
    refreshRef.current = async () => {
      if (!checkout || !project) return;

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setError(isId ? 'Sesi kamu berakhir. Silakan masuk kembali.' : 'Your session expired. Please sign in again.');
        return;
      }

      const response = await fetch(
        `/api/payments/status?order_id=${encodeURIComponent(checkout.order_id)}`,
        {
          headers: { Authorization: `Bearer ${session.access_token}` },
          cache: 'no-store',
        }
      );
      const data = (await response.json().catch(() => null)) as BoostStatusResponse | null;

      if (!response.ok) {
        throw new Error(
          (data as { error?: string } | null)?.error ||
            (isId ? 'Belum dapat memverifikasi status pembayaran.' : 'Could not verify payment status yet.')
        );
      }

      if (data?.status === 'paid' || data?.status === 'settled') {
        setPaymentStatus('paid');
        setBoostedUntil(data.boosted_until ?? null);
        setStep('paid');
        if (!paidNotifiedRef.current) {
          paidNotifiedRef.current = true;
          window.dispatchEvent(new Event('skillforge:payment-updated'));
          onBoostedRef.current?.(data.boosted_until ?? null);
          notifyRef.current({
            title: isId ? 'Boost Proyek aktif' : 'Project Boost active',
            description: isId
              ? `${project.title} kini disematkan di paling atas selama 7 hari.`
              : `${project.title} is now pinned at the top for 7 days.`,
            tone: 'success',
          });
        }
        return;
      }

      if (data?.status && data.status !== 'pending') {
        setPaymentStatus(data.status);
      }
    };
  }, [checkout, isId, project]);

  useEffect(() => {
    if (step !== 'qris' || !checkout) return;
    let active = true;

    const poll = async () => {
      try {
        await refreshRef.current();
      } catch {
        // Polling is best-effort; manual check surfaces errors.
      }
    };

    void poll();
    const interval = window.setInterval(() => {
      if (active) void poll();
    }, 4000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [step, checkout]);

  if (!open || !project) return null;

  const alreadyBoosted = isProjectBoosted({
    is_boosted: project.is_boosted,
    boosted_until: project.boosted_until,
  });
  const currentExpiryLabel = formatBoostExpiry(project.boosted_until, language);
  const nextExpiryLabel = formatBoostExpiry(boostedUntil, language);

  const startCheckout = async () => {
    if (!isAdmin && !consentAccepted) {
      setError(
        isId
          ? 'Harap setujui ketentuan transaksi sebelum melanjutkan.'
          : 'Please accept the transaction terms before continuing.'
      );
      return;
    }

    try {
      setIsProcessing(true);
      setError(null);

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error(
          isId ? 'Silakan masuk ke akun SkillForge kamu terlebih dahulu.' : 'Please sign in to your SkillForge account first.'
        );
      }

      const response = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          paymentType: 'project_boost',
          projectId: project.id,
          consentAccepted: true,
        }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.order_id) {
        throw new Error(data?.error || (isId ? 'Gagal membuat checkout QRIS.' : 'Could not create QRIS checkout.'));
      }

      if (data.status === 'paid' || data.admin_complimentary) {
        setCheckout({
          order_id: String(data.order_id),
          invoice: String(data.invoice || 'ADMIN-COMPLIMENTARY'),
          amount_idr: 0,
          final_amount_idr: 0,
          payment_url: null,
          qr_string: null,
          expires_at: String(data.boosted_until || new Date().toISOString()),
        });
        setPaymentStatus('paid');
        setBoostedUntil(data.boosted_until ? String(data.boosted_until) : null);
        setStep('paid');
        if (!paidNotifiedRef.current) {
          paidNotifiedRef.current = true;
          window.dispatchEvent(new Event('skillforge:payment-updated'));
          onBoostedRef.current?.(data.boosted_until ? String(data.boosted_until) : null);
          notifyRef.current({
            title: isId ? 'Boost Gratis Admin aktif' : 'Admin Complimentary Boost active',
            description: isId
              ? `${project.title} kini disematkan di paling atas selama 7 hari dengan Rp 0.`
              : `${project.title} is now pinned at the top for 7 days at Rp 0.`,
            tone: 'success',
          });
        }
        return;
      }

      if (!data?.invoice) {
        throw new Error(data?.error || (isId ? 'Gagal membuat checkout QRIS.' : 'Could not create QRIS checkout.'));
      }

      setCheckout({
        order_id: String(data.order_id),
        invoice: String(data.invoice),
        amount_idr: Number(data.amount_idr) || catalog.priceIdr,
        final_amount_idr: Number(data.final_amount_idr) || catalog.priceIdr,
        payment_url: data.payment_url ? String(data.payment_url) : null,
        qr_string: data.qr_string ? String(data.qr_string) : null,
        expires_at: String(
          data.expires_at || new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString()
        ),
      });
      setPaymentStatus('pending');
      setNow(Date.now());
      setStep('qris');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isId
            ? 'Checkout tidak dapat diproses.'
            : 'Checkout could not be processed.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const manualCheck = async () => {
    try {
      setIsChecking(true);
      setError(null);
      await refreshRef.current();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isId
            ? 'Verifikasi pembayaran gagal.'
            : 'Payment verification failed.'
      );
    } finally {
      setIsChecking(false);
    }
  };

  const resetCheckout = () => {
    setCheckout(null);
    setStep('summary');
    setPaymentStatus('pending');
    setError(null);
  };

  const content = (
    <div
      className="fixed inset-0 z-[130] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-md animate-fadeIn sm:py-8"
      role="presentation"
      data-lenis-prevent
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="boost-project-modal-title"
        tabIndex={-1}
        className="my-auto w-full max-w-2xl rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 p-2 shadow-2xl backdrop-blur-2xl animate-scaleUp focus:outline-none"
      >
        <SpotlightCard className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-amber-500/45 bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-[var(--sf-gold)]">
                <Zap className="h-3 w-3" aria-hidden="true" />
                {catalog.promoLabel} · {catalog.discountBadge}
              </div>
              <h2
                id="boost-project-modal-title"
                className="text-balance text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl"
              >
                {step === 'qris'
                  ? isId
                    ? 'Pindai QRIS untuk aktifkan boost 7 hari'
                    : 'Scan QRIS to activate 7-day boost'
                  : step === 'paid'
                    ? isId
                      ? 'Boost proyek 7 hari kamu kini aktif'
                      : 'Your 7-day project boost is active'
                    : alreadyBoosted
                      ? isId
                        ? 'Perpanjang boost proyek (+7 hari)'
                        : 'Extend project boost (+7 days)'
                      : isId
                        ? 'Sorot proyek ini'
                        : 'Boost this project'}
              </h2>
              <p className="mt-1.5 max-w-xl text-pretty text-sm leading-relaxed text-[var(--text-secondary)]">
                {step === 'qris'
                  ? isId
                    ? 'Bayar lewat aplikasi bank Indonesia atau e-wallet yang mendukung QRIS. Verifikasi berjalan otomatis.'
                    : 'Pay with any Indonesian banking app or e-wallet that supports QRIS. Verification runs automatically.'
                  : step === 'paid'
                    ? isId
                      ? `${project.title} disematkan di paling atas Jelajahi dan Peluang${
                          nextExpiryLabel ? ` hingga ${nextExpiryLabel}` : ' selama 7 hari'
                        }.`
                      : `${project.title} is pinned at the top of Explore and Opportunities${
                          nextExpiryLabel ? ` until ${nextExpiryLabel}` : ' for 7 days'
                        }.`
                    : isId
                      ? `Sematkan "${project.title}" di paling atas feed kampus selama 7 hari untuk menjangkau lebih banyak builder dengan cepat.`
                      : `Pin "${project.title}" to the top of campus feeds for 7 days to reach more builders fast.`}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={isId ? 'Tutup dialog boost proyek' : 'Close project boost dialog'}
              className="shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-2 text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] active:scale-[0.98]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {step === 'summary' && (
            <div className="mt-5 space-y-4">
              <div className="rounded-xl border border-amber-500/45 bg-amber-500/[0.06] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[var(--text-muted)]">
                      {isId ? 'Proyek' : 'Project'}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-bold text-[var(--text-primary)]">
                      {project.title}
                    </p>
                    {alreadyBoosted && currentExpiryLabel && (
                      <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[var(--sf-gold)]">
                        <Zap className="h-3 w-3" aria-hidden="true" />
                        {isId
                          ? `Sedang disorot hingga ${currentExpiryLabel} (perpanjang +7 hari)`
                          : `Currently boosted until ${currentExpiryLabel} (extends +7 days)`}
                      </p>
                    )}
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="flex items-baseline justify-end gap-2">
                      <span className="line-through text-[var(--text-muted)] tabular-nums text-sm">
                        {isAdmin ? catalog.priceLabel : catalog.originalPriceLabel}
                      </span>
                      <span className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                        {isAdmin ? 'Rp 0' : catalog.priceLabel}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[var(--text-muted)]">
                      {isAdmin
                        ? isId
                          ? 'Gratis · 7 hari'
                          : 'Complimentary · 7 days'
                        : catalog.periodLabel}
                    </p>
                  </div>
                </div>

                <ul className="mt-4 space-y-2 border-t border-amber-500/20 pt-3">
                  {(isId ? BOOST_BENEFITS_ID : BOOST_BENEFITS_EN).map((benefit) => (
                    <li
                      key={benefit}
                      className="flex items-start gap-2 text-xs leading-snug text-[var(--text-secondary)]"
                    >
                      <Check
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sf-emerald-soft)]"
                        aria-hidden="true"
                      />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[var(--text-primary)]">
                    {catalog.name} · QRIS
                  </p>
                  <p className="text-sm font-bold tabular-nums text-[var(--text-primary)]">
                    {catalog.priceLabel}
                  </p>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {isId
                    ? `Boost 7 hari sekali bayar, aktif otomatis setelah pembayaran QRIS terverifikasi. Semua biaya sudah termasuk — kamu membayar tepat ${catalog.priceLabel} via QRIS.`
                    : `One-time 7-day boost, activated automatically once QRIS payment is verified. All fees included — you pay exactly ${catalog.priceLabel} via QRIS.`}
                </p>

                <label className="mt-3 flex items-start gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(event) => setConsentAccepted(event.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[var(--sf-action)]"
                  />
                  <span className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {isId ? 'Saya menyetujui ' : 'I agree to the '}
                    <Link
                      href="/terms"
                      className="font-semibold text-[var(--sf-action)] hover:underline"
                    >
                      {isId ? 'Ketentuan Transaksi' : 'Transaction Terms'}
                    </Link>
                    ,{' '}
                    <Link
                      href="/terms#refund"
                      className="font-semibold text-[var(--sf-action)] hover:underline"
                    >
                      {isId ? 'Kebijakan Pengembalian Dana' : 'Refund Policy'}
                    </Link>
                    {isId ? ', serta pemrosesan pembayaran QRIS.' : ', and QRIS payment processing.'}
                  </span>
                </label>

                {error && (
                  <p
                    role="alert"
                    className="sf-shake mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-[var(--sf-maroon)]"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => void startCheckout()}
                  disabled={isProcessing || (!isAdmin && !consentAccepted)}
                  className="sf-btn-primary mt-3 h-11 w-full rounded-lg text-xs tabular-nums disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      {isAdmin
                        ? isId
                          ? 'Mengaktifkan boost gratis…'
                          : 'Activating free boost…'
                        : isId
                          ? 'Membuat QRIS…'
                          : 'Generating QRIS…'}
                    </>
                  ) : (
                    <>
                      <Zap className="h-4 w-4" aria-hidden="true" />
                      {isAdmin
                        ? isId
                          ? 'Aktifkan Boost Gratis · Rp 0'
                          : 'Activate Free Boost · Rp 0'
                        : isId
                          ? `Bayar via QRIS · ${catalog.priceLabel}`
                          : `Pay via QRIS · ${catalog.priceLabel}`}
                    </>
                  )}
                </button>
                <p className="mt-2.5 flex items-center gap-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                  <ShieldCheck
                    className="h-3.5 w-3.5 shrink-0 text-[var(--sf-emerald-soft)]"
                    aria-hidden="true"
                  />
                  {isId
                    ? 'Checkout QRIS instan · aktivasi boost 7 hari otomatis'
                    : 'Instant QRIS checkout · automatic 7-day boost activation'}
                </p>
              </div>
            </div>
          )}

          {step === 'qris' && checkout && (
            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-[240px_1fr]">
                <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white p-3">
                  {isRenderingQr ? (
                    <div
                      aria-label={isId ? 'Membuat kode QRIS' : 'Rendering QRIS code'}
                      className="flex h-[220px] w-[220px] items-center justify-center rounded-lg bg-[var(--sf-surface-subtle)] animate-pulse"
                    >
                      <Loader2 className="h-6 w-6 animate-spin text-[var(--sf-text-subtle)]" aria-hidden="true" />
                    </div>
                  ) : localQrDataUrl ? (
                    <Image
                      src={localQrDataUrl}
                      alt={isId ? 'Kode pembayaran QRIS' : 'QRIS payment code'}
                      width={240}
                      height={240}
                      unoptimized
                      className="h-[220px] w-[220px] rounded-lg object-contain"
                    />
                  ) : (
                    <div className="flex h-[220px] w-[220px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] p-4 text-center">
                      <QrCode className="h-8 w-8 text-[var(--sf-text-quiet)]" aria-hidden="true" />
                      <p className="text-xs font-semibold text-[var(--sf-text-quiet)]">
                        {isId
                          ? 'Buka halaman pembayaran di bawah untuk melihat kode QRIS kamu'
                          : 'Open the payment page below to view your QRIS code'}
                      </p>
                    </div>
                  )}
                  <p className="mt-2 text-center text-xs font-medium text-[var(--sf-text-quiet)]">
                    {isId ? 'Pembayaran QRIS' : 'QRIS checkout'}
                  </p>
                </div>

                <div className="min-w-0 space-y-3">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4">
                    <p className="text-xs font-semibold text-[var(--text-muted)]">
                      {isId ? 'Nominal transfer' : 'Transfer amount'}
                    </p>
                    <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
                      {formatIdr(checkout.final_amount_idr)}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {isId
                        ? `Semua biaya sudah termasuk — bayar tepat ${formatIdr(checkout.final_amount_idr)} via QRIS. Verifikasi selesai otomatis setelah dibayar.`
                        : `All fees included — you pay exactly ${formatIdr(checkout.final_amount_idr)} via QRIS. Verification completes automatically once paid.`}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                      <LivePulseDot tone={isExpired ? 'amber' : 'emerald'} pulse={!isExpired} />
                      {isExpired
                        ? isId
                          ? 'QRIS kedaluwarsa'
                          : 'QRIS expired'
                        : isId
                          ? 'Menunggu pembayaran QRIS...'
                          : 'Waiting for QRIS payment...'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold tabular-nums text-[var(--text-primary)]">
                      <Clock className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                      {formatCountdown(secondsLeft)}
                    </span>
                  </div>

                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                    <p className="truncate font-mono text-xs text-[var(--text-muted)]">
                      {checkout.order_id}
                    </p>
                    <p className="truncate font-mono text-xs text-[var(--text-muted)]">
                      {isId ? 'Faktur:' : 'Invoice:'} {checkout.invoice}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2">
                    {checkout.payment_url && (
                      <a
                        href={checkout.payment_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="sf-btn-secondary h-10 w-full rounded-lg text-xs"
                      >
                        {isId ? 'Buka halaman pembayaran' : 'Open payment page'}
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => void manualCheck()}
                      disabled={isChecking}
                      className="sf-btn-primary h-10 w-full rounded-lg text-xs disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isChecking ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          {isId ? 'Memeriksa status…' : 'Checking status…'}
                        </>
                      ) : isId ? (
                        'Saya Sudah Bayar / Cek Status'
                      ) : (
                        'I Have Paid / Check Status'
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={resetCheckout}
                      className="text-xs font-semibold text-[var(--text-muted)] underline-offset-2 hover:text-[var(--text-primary)] hover:underline"
                    >
                      {isId ? 'Buat QRIS baru' : 'Start a new QRIS'}
                    </button>
                  </div>
                </div>
              </div>

              {paymentStatus !== 'pending' && paymentStatus !== 'paid' && (
                <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-[var(--sf-gold)]">
                  {isId
                    ? `Status QRIS: ${paymentStatus}. Buat kode baru jika faktur ini sudah kedaluwarsa.`
                    : `QRIS status: ${paymentStatus}. Generate a fresh code if this invoice has expired.`}
                </p>
              )}

              {error && (
                <p
                  role="alert"
                  className="sf-shake rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-[var(--sf-maroon)]"
                >
                  {error}
                </p>
              )}

              <p className="flex items-center gap-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                <ShieldCheck
                  className="h-3.5 w-3.5 shrink-0 text-[var(--sf-emerald-soft)]"
                  aria-hidden="true"
                />
                {isId
                  ? 'SkillForge tidak pernah menyimpan detail kartu atau kredensial perbankan.'
                  : 'SkillForge never stores card details or banking credentials.'}
              </p>
            </div>
          )}

          {step === 'paid' && (
            <div className="mt-6 flex flex-col items-center rounded-xl border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/[0.08] px-5 py-8 text-center">
              <span className="sf-check-pop flex h-14 w-14 items-center justify-center rounded-full border border-[var(--sf-emerald)]/40 bg-[var(--sf-emerald)]/15 text-[var(--sf-emerald-soft)]">
                <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-bold text-[var(--text-primary)]">
                {isId ? 'Pembayaran QRIS terverifikasi' : 'QRIS payment verified'}
              </h3>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
                {isId
                  ? `${project.title} kini memiliki Boost Proyek aktif selama 7 hari${
                      nextExpiryLabel ? ` (berakhir ${nextExpiryLabel})` : ''
                    }. Lencana Disorot dan penempatan teratas sudah aktif.`
                  : `${project.title} now has an active 7-day Project Boost${
                      nextExpiryLabel ? ` (expires ${nextExpiryLabel})` : ''
                    }. Your amber Boosted badge and top-of-feed placement are live.`}
              </p>
              <div className="mt-4 grid w-full max-w-sm gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-left text-xs">
                <div className="flex justify-between gap-3">
                  <span className="text-[var(--text-muted)]">{isId ? 'ID Pesanan' : 'Order ID'}</span>
                  <span className="truncate font-mono text-[var(--text-primary)]">
                    {checkout?.order_id || '-'}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[var(--text-muted)]">Item</span>
                  <span className="truncate font-medium text-[var(--text-primary)]">
                    {catalog.shortLabel} ({isId ? '7 hari' : '7 days'})
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[var(--text-muted)]">Total</span>
                  <span className="font-bold tabular-nums text-[var(--text-primary)]">
                    {formatIdr(checkout?.final_amount_idr ?? catalog.priceIdr)}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[var(--text-muted)]">{isId ? 'Metode' : 'Method'}</span>
                  <span className="font-semibold text-[var(--text-primary)]">QRIS</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="sf-btn-primary mt-5 h-10 min-w-40 rounded-lg text-xs"
              >
                {isId ? 'Selesai' : 'Done'}
              </button>
            </div>
          )}

          <div className="mt-5 flex items-center justify-between gap-3 pt-2">
            <p className="text-xs text-[var(--text-muted)]">
              {isId ? 'Boost QRIS 7 hari sekali bayar' : '7-day one-time QRIS boost'}
            </p>
            <Link
              href="/contact"
              className="text-xs font-semibold text-[var(--sf-action)] hover:underline"
            >
              {isId ? 'Butuh bantuan pembayaran?' : 'Need payment help?'}
            </Link>
          </div>
        </SpotlightCard>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : null;
}
