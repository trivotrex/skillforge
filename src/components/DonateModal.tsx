'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Heart,
  Loader2,
  QrCode,
  ShieldCheck,
  X,
} from 'lucide-react';
import { SpotlightCard } from '@/components/react-bits/SpotlightCard';
import { LivePulseDot } from '@/components/ui/uiverse-micro';
import { useToast } from '@/components/ui/ToastProvider';
import { useLanguage } from '@/context/LanguageContext';

interface DonateModalProps {
  open: boolean;
  onClose: () => void;
}

interface DonateCheckout {
  order_id: string;
  invoice: string;
  amount_idr: number;
  final_amount_idr: number;
  payment_url: string | null;
  qr_string: string | null;
  expires_at: string;
}

const PRESET_AMOUNTS = [5000, 10000, 25000, 50000];
const MIN_DONATION_IDR = 1000;
const MAX_DONATION_IDR = 10_000_000;

function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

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

export function DonateModal({ open, onClose }: DonateModalProps) {
  const { notify } = useToast();
  const { isId } = useLanguage();
  const isIdRef = useRef(isId);
  useEffect(() => {
    isIdRef.current = isId;
  }, [isId]);
  const [amountInput, setAmountInput] = useState('10000');
  const [note, setNote] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<DonateCheckout | null>(null);
  const [step, setStep] = useState<'amount' | 'qris' | 'paid'>('amount');
  const [paymentStatus, setPaymentStatus] = useState<string>('pending');
  const [now, setNow] = useState(() => Date.now());
  const [localQrDataUrl, setLocalQrDataUrl] = useState<string | null>(null);
  const [isRenderingQr, setIsRenderingQr] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(open, onClose, dialogRef);
  const notifyRef = useRef(notify);
  const refreshRef = useRef<() => Promise<void>>(async () => undefined);

  useEffect(() => {
    notifyRef.current = notify;
  }, [notify]);

  useEffect(() => {
    if (!open) return;
    setAmountInput('10000');
    setNote('');
    setIsProcessing(false);
    setIsChecking(false);
    setError(null);
    setCheckout(null);
    setStep('amount');
    setPaymentStatus('pending');
    setNow(Date.now());
  }, [open]);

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

  useEffect(() => {
    refreshRef.current = async () => {
      if (!checkout) return;

      const response = await fetch(
        `/api/payments/donate/status?invoice=${encodeURIComponent(checkout.invoice)}`,
        { cache: 'no-store' }
      );
      const data = (await response.json().catch(() => null)) as {
        status?: string;
        error?: string;
      } | null;

      if (!response.ok) {
        throw new Error(
          data?.error ||
            (isIdRef.current
              ? 'Belum dapat memverifikasi status donasi.'
              : 'Could not verify donation status yet.')
        );
      }

      if (data?.status === 'paid' || data?.status === 'settled') {
        setPaymentStatus('paid');
        setStep('paid');
        notifyRef.current({
          title: isIdRef.current ? 'Terima kasih atas donasinya' : 'Thank you for donating',
          description: isIdRef.current
            ? `Donasi ${formatIdr(checkout.amount_idr)} kamu untuk SkillForge telah diterima.`
            : `Your ${formatIdr(checkout.amount_idr)} donation to SkillForge was received.`,
          tone: 'success',
        });
        return;
      }

      if (data?.status && data.status !== 'pending') {
        setPaymentStatus(data.status);
      }
    };
  }, [checkout]);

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

  if (!open) return null;

  const parsedAmount = Number(amountInput.replace(/[^\d]/g, '')) || 0;
  const isAmountValid =
    parsedAmount >= MIN_DONATION_IDR && parsedAmount <= MAX_DONATION_IDR;

  const secondsLeft = checkout
    ? Math.max(0, Math.floor((new Date(checkout.expires_at).getTime() - now) / 1000))
    : 0;
  const isExpired = step === 'qris' && secondsLeft <= 0;

  const startDonation = async () => {
    if (!isAmountValid) {
      setError(
        isId
          ? 'Masukkan nominal antara Rp 1.000 dan Rp 10.000.000.'
          : 'Enter a custom amount between Rp 1.000 and Rp 10.000.000.'
      );
      return;
    }

    try {
      setIsProcessing(true);
      setError(null);

      const response = await fetch('/api/payments/donate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountIdr: parsedAmount,
          note: note.trim() || undefined,
        }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.order_id || !data?.invoice) {
        throw new Error(
          data?.error || (isId ? 'Gagal membuat QRIS donasi.' : 'Could not generate donation QRIS.')
        );
      }

      setCheckout({
        order_id: String(data.order_id),
        invoice: String(data.invoice),
        amount_idr: Number(data.amount_idr) || parsedAmount,
        final_amount_idr: Number(data.final_amount_idr) || parsedAmount,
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
            ? 'Gagal memulai donasi.'
            : 'Could not start donation.'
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
            ? 'Gagal memeriksa status pembayaran.'
            : 'Status check failed.'
      );
    } finally {
      setIsChecking(false);
    }
  };

  const resetDonation = () => {
    setCheckout(null);
    setStep('amount');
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
        aria-labelledby="donate-modal-title"
        tabIndex={-1}
        className="my-auto w-full max-w-xl rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 p-2 shadow-2xl backdrop-blur-2xl animate-scaleUp focus:outline-none"
      >
        <SpotlightCard className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2
                id="donate-modal-title"
                className="flex items-center gap-2 text-balance text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl"
              >
                <Heart className="h-5 w-5 text-[var(--sf-action)]" aria-hidden="true" />
                {step === 'qris'
                  ? isId
                    ? 'Pindai QRIS untuk selesaikan donasi'
                    : 'Scan QRIS to complete your donation'
                  : step === 'paid'
                    ? isId
                      ? 'Terima kasih telah mendukung SkillForge'
                      : 'Thank you for supporting SkillForge'
                    : isId
                      ? 'Dukung SkillForge'
                      : 'Support SkillForge'}
              </h2>
              <p className="mt-1.5 max-w-md text-pretty text-sm leading-relaxed text-[var(--text-secondary)]">
                {step === 'qris'
                  ? isId
                    ? 'Pindai dengan aplikasi m-banking atau e-wallet Indonesia yang mendukung QRIS.'
                    : 'Scan with any Indonesian banking app or e-wallet that supports QRIS.'
                  : step === 'paid'
                    ? isId
                      ? 'Kontribusimu membantu kolaborasi mahasiswa tetap terjangkau di berbagai kampus.'
                      : 'Your contribution helps keep student collaboration accessible across campuses.'
                    : isId
                      ? 'Masukkan nominal Rupiah sesuai keinginanmu untuk mendukung proyek ini. Donasi tidak termasuk PPN/pajak.'
                      : 'Enter any custom amount in Rupiah to support the project. Donations do not include PPN/tax.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={isId ? 'Tutup dialog donasi' : 'Close donation dialog'}
              className="shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-2 text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] active:scale-[0.98]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {step === 'amount' && (
            <div className="mt-5 space-y-4">
              <div>
                <p className="text-xs font-semibold text-[var(--text-muted)]">
                  {isId ? 'Nominal cepat' : 'Quick amounts'}
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {PRESET_AMOUNTS.map((preset) => {
                    const active = parsedAmount === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setAmountInput(String(preset));
                          setError(null);
                        }}
                        className={`rounded-xl border px-3 py-2 text-xs font-bold tabular-nums transition-colors ${
                          active
                            ? 'border-[var(--sf-action)] bg-[var(--sf-action-bg)]/12 text-[var(--text-primary)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {formatIdr(preset)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="donate-custom-amount"
                  className="block text-xs font-semibold text-[var(--text-muted)]"
                >
                  {isId ? 'Nominal kustom (IDR)' : 'Custom amount (IDR)'}
                </label>
                <div className="mt-1.5 flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 focus-within:border-[var(--sf-action)]">
                  <span className="text-sm font-bold text-[var(--text-muted)]">Rp</span>
                  <input
                    id="donate-custom-amount"
                    type="text"
                    inputMode="numeric"
                    value={amountInput}
                    onChange={(event) => {
                      const digits = event.target.value.replace(/[^\d]/g, '').slice(0, 8);
                      setAmountInput(digits);
                      setError(null);
                    }}
                    placeholder="10000"
                    className="h-11 w-full bg-transparent px-2.5 text-base font-bold tabular-nums text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                  />
                </div>
                <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                  {isId
                    ? 'Minimal Rp 1.000 · Tidak termasuk PPN/pajak (biaya gateway QRIS ditambahkan saat checkout).'
                    : 'Minimum Rp 1.000 · Excludes PPN/tax (any QRIS gateway fee is added at checkout).'}
                </p>
              </div>

              <div>
                <label
                  htmlFor="donate-note"
                  className="block text-xs font-semibold text-[var(--text-muted)]"
                >
                  {isId ? 'Pesan opsional' : 'Optional message'}
                </label>
                <input
                  id="donate-note"
                  type="text"
                  maxLength={80}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder={isId ? 'Catatan opsional untuk tim' : 'Optional note for the team'}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--sf-action)] focus:outline-none"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="sf-shake rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-[var(--sf-maroon)]"
                >
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={() => void startDonation()}
                disabled={isProcessing || !isAmountValid}
                className="sf-btn-primary h-11 w-full rounded-lg text-xs tabular-nums disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    {isId ? 'Membuat QRIS…' : 'Generating QRIS…'}
                  </>
                ) : isAmountValid ? (
                  isId
                    ? `Donasi ${formatIdr(parsedAmount)} via QRIS`
                    : `Donate ${formatIdr(parsedAmount)} via QRIS`
                ) : isId ? (
                  'Masukkan nominal untuk lanjut'
                ) : (
                  'Enter an amount to continue'
                )}
              </button>

              <p className="flex items-center gap-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                <ShieldCheck
                  className="h-3.5 w-3.5 shrink-0 text-[var(--sf-emerald-soft)]"
                  aria-hidden="true"
                />
                {isId
                  ? 'Donasi sukarela · tidak termasuk PPN/pajak atau membuka paket keanggotaan berbayar.'
                  : 'Voluntary donation · does not include PPN/tax or unlock paid membership tiers.'}
              </p>
            </div>
          )}

          {step === 'qris' && checkout && (
            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-[220px_1fr]">
                <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white p-3">
                  {isRenderingQr ? (
                    <div
                      aria-label={isId ? 'Memuat kode QRIS' : 'Rendering QRIS code'}
                      className="flex h-[200px] w-[200px] items-center justify-center rounded-lg bg-[var(--sf-surface-subtle)] animate-pulse"
                    >
                      <Loader2 className="h-6 w-6 animate-spin text-[var(--sf-text-subtle)]" aria-hidden="true" />
                    </div>
                  ) : localQrDataUrl ? (
                    <Image
                      src={localQrDataUrl}
                      alt={isId ? 'Kode QRIS donasi' : 'Donation QRIS code'}
                      width={220}
                      height={220}
                      unoptimized
                      className="h-[200px] w-[200px] rounded-lg object-contain"
                    />
                  ) : (
                    <div className="flex h-[200px] w-[200px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--sf-border)] bg-[var(--sf-surface-subtle)] p-4 text-center">
                      <QrCode className="h-8 w-8 text-[var(--sf-text-quiet)]" aria-hidden="true" />
                      <p className="text-xs font-semibold text-[var(--sf-text-quiet)]">
                        {isId
                          ? 'Buka halaman pembayaran di bawah untuk melihat kode QRIS'
                          : 'Open the payment page below to view your QRIS code'}
                      </p>
                    </div>
                  )}
                  <p className="mt-2 text-center text-xs font-medium text-[var(--sf-text-quiet)]">
                    {isId ? 'Donasi QRIS' : 'QRIS donation'}
                  </p>
                </div>

                <div className="min-w-0 space-y-3">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4">
                    <p className="text-xs font-semibold text-[var(--text-muted)]">
                      {isId ? 'Total bayar QRIS' : 'QRIS total to pay'}
                    </p>
                    <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
                      {formatIdr(checkout.final_amount_idr)}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {isId ? 'Donasi:' : 'Donation:'} {formatIdr(checkout.amount_idr)} (
                      {isId ? 'tidak termasuk PPN/pajak' : 'excludes PPN/tax'}
                      {checkout.final_amount_idr > checkout.amount_idr
                        ? isId
                          ? ` + ${formatIdr(checkout.final_amount_idr - checkout.amount_idr)} biaya QRIS`
                          : ` + ${formatIdr(checkout.final_amount_idr - checkout.amount_idr)} QRIS fee`
                        : ''}
                      ).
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
                      onClick={resetDonation}
                      className="text-xs font-semibold text-[var(--text-muted)] underline-offset-2 hover:text-[var(--text-primary)] hover:underline"
                    >
                      {isId ? 'Ubah nominal' : 'Change amount'}
                    </button>
                  </div>
                </div>
              </div>

              {paymentStatus !== 'pending' && paymentStatus !== 'paid' && (
                <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-[var(--sf-amber)]">
                  {isId
                    ? `Status QRIS: ${paymentStatus}. Buat kode baru jika invoice ini kedaluwarsa.`
                    : `QRIS status: ${paymentStatus}. Generate a new code if this invoice has expired.`}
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
            </div>
          )}

          {step === 'paid' && (
            <div className="mt-6 flex flex-col items-center rounded-xl border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/[0.08] px-5 py-8 text-center">
              <span className="sf-check-pop flex h-14 w-14 items-center justify-center rounded-full border border-[var(--sf-emerald)]/40 bg-[var(--sf-emerald)]/15 text-[var(--sf-emerald-soft)]">
                <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-bold text-[var(--text-primary)]">
                {isId ? 'Donasi diterima' : 'Donation received'}
              </h3>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[var(--text-secondary)]">
                {isId
                  ? `Terima kasih telah berkontribusi ${formatIdr(checkout?.amount_idr ?? parsedAmount)} untuk mendukung SkillForge.`
                  : `Thank you for chipping in ${formatIdr(checkout?.amount_idr ?? parsedAmount)} to support SkillForge.`}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="sf-btn-primary mt-5 h-10 min-w-40 rounded-lg text-xs"
              >
                {isId ? 'Selesai' : 'Done'}
              </button>
            </div>
          )}
        </SpotlightCard>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : null;
}
