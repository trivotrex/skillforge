'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import {
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { SubscriptionTier } from '@/types/database';
import { TIER_META, tierLabel } from '@/lib/subscription';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/ToastProvider';
import { Magnet } from '@/components/react-bits/Magnet';
import { SpotlightCard } from '@/components/react-bits/SpotlightCard';
import { LivePulseDot } from '@/components/ui/uiverse-micro';
import { supabase } from '@/lib/supabaseClient';
import type { UpgradePrompt } from '@/components/subscription/SubscriptionContext';

interface UpgradeModalProps {
  prompt: UpgradePrompt | null;
  onClose: () => void;
}

type PaidTier = Exclude<SubscriptionTier, 'free'>;

interface QrisCheckout {
  order_id: string;
  invoice: string;
  amount_idr: number;
  final_amount_idr: number;
  payment_url: string | null;
  qr_string: string | null;
  expires_at: string;
}

interface StatusResponse {
  status?: string;
  tier?: SubscriptionTier;
  expires_at?: string | null;
}

const PAID_PLAN_ORDER: PaidTier[] = ['plus', 'pro'];

const PLAN_BULLETS: Record<PaidTier, string[]> = {
  plus: [
    'Unlimited applications + cross-campus',
    'Up to 5 active projects, unlimited roles',
    'Full skill-gap breakdown + direct talent invites',
  ],
  pro: [
    'Everything in Plus, with no project limits',
    '⚡ Highlighted project posts + Featured Roles boost',
    '🌟 Recommended applications + Pro Builder directory boost',
  ],
};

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

function qrImageSource(checkout: QrisCheckout): string | null {
  if (!checkout.qr_string) return null;
  if (/^https?:\/\//i.test(checkout.qr_string)) return checkout.qr_string;
  if (/^data:image\//i.test(checkout.qr_string)) return checkout.qr_string;
  if (checkout.qr_string.startsWith('/')) {
    return `https://www.bayar.gg${checkout.qr_string}`;
  }
  return `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(
    checkout.qr_string
  )}`;
}

export function UpgradeModal({ prompt, onClose }: UpgradeModalProps) {
  const { subscriptionTier, refreshProfile } = useAuth();
  const { notify } = useToast();
  const [selectedTier, setSelectedTier] = useState<PaidTier>('plus');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<QrisCheckout | null>(null);
  const [step, setStep] = useState<'summary' | 'qris' | 'paid'>('summary');
  const [paymentStatus, setPaymentStatus] = useState<string>('pending');
  const [now, setNow] = useState(() => Date.now());
  const dialogRef = useRef<HTMLDivElement>(null);
  const lastPromptRef = useRef<UpgradePrompt | null>(null);
  const notifyRef = useRef(notify);
  const refreshRef = useRef<() => Promise<void>>(async () => undefined);

  useEffect(() => {
    notifyRef.current = notify;
  }, [notify]);

  useEffect(() => {
    if (!prompt) {
      lastPromptRef.current = null;
      return;
    }
    if (lastPromptRef.current === prompt) return;
    lastPromptRef.current = prompt;

    setSelectedTier(
      prompt.recommendedTier ?? (subscriptionTier === 'pro' ? 'pro' : 'plus')
    );
    setConsentAccepted(false);
    setIsProcessing(false);
    setIsChecking(false);
    setError(null);
    setCheckout(null);
    setStep('summary');
    setPaymentStatus('pending');
    setNow(Date.now());
  }, [prompt, subscriptionTier]);

  useEffect(() => {
    if (!prompt) return;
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
  }, [prompt, onClose]);

  useEffect(() => {
    if (step !== 'qris') return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [step]);

  const selectedMeta = useMemo(() => TIER_META[selectedTier], [selectedTier]);
  const secondsLeft = checkout
    ? Math.max(0, Math.floor((new Date(checkout.expires_at).getTime() - now) / 1000))
    : 0;
  const isExpired = step === 'qris' && secondsLeft <= 0;

  useEffect(() => {
    refreshRef.current = async () => {
      if (!checkout) return;

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setError('Sesi login tidak ditemukan. Silakan masuk kembali.');
        return;
      }

      const response = await fetch(
        `/api/payments/status?order_id=${encodeURIComponent(checkout.order_id)}`,
        {
          headers: { Authorization: `Bearer ${session.access_token}` },
          cache: 'no-store',
        }
      );
      const data = (await response.json().catch(() => null)) as StatusResponse | null;

      if (!response.ok) {
        throw new Error(
          (data as { error?: string } | null)?.error ||
            'Status pembayaran belum dapat diverifikasi.'
        );
      }

      if (data?.status === 'paid' || data?.status === 'settled') {
        setPaymentStatus('paid');
        setStep('paid');
        await refreshProfile().catch(() => undefined);
        window.dispatchEvent(new Event('skillforge:payment-updated'));
        notifyRef.current({
          title: 'Pembayaran berhasil',
          description: `${
            TIER_META[(data.tier || selectedTier) as PaidTier].name
          } aktif selama 30 hari.`,
          tone: 'success',
        });
        return;
      }

      if (data?.status && data.status !== 'pending') {
        setPaymentStatus(data.status);
      }
    };
  }, [checkout, selectedTier, refreshProfile]);

  useEffect(() => {
    if (step !== 'qris' || !checkout) return;
    let active = true;

    const poll = async () => {
      try {
        await refreshRef.current();
      } catch {
        // Polling is best-effort; the manual check button surfaces errors.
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

  if (!prompt) return null;

  const startCheckout = async () => {
    if (!consentAccepted) {
      setError('Centang persetujuan transaksi sebelum melanjutkan.');
      return;
    }

    try {
      setIsProcessing(true);
      setError(null);

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('Silakan masuk ke akun SkillForge terlebih dahulu.');
      }

      const response = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          planTier: selectedTier,
          consentAccepted: true,
        }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.order_id || !data?.invoice) {
        throw new Error(data?.error || 'Checkout QRIS BAYAR GG gagal dibuat.');
      }

      setCheckout({
        order_id: String(data.order_id),
        invoice: String(data.invoice),
        amount_idr: Number(data.amount_idr) || selectedMeta.priceIdr,
        final_amount_idr: Number(data.final_amount_idr) || selectedMeta.priceIdr,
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
      setError(err instanceof Error ? err.message : 'Checkout gagal diproses.');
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
      setError(err instanceof Error ? err.message : 'Verifikasi pembayaran gagal.');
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

  const qrSrc = checkout ? qrImageSource(checkout) : null;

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
        aria-labelledby="upgrade-modal-title"
        tabIndex={-1}
        className="w-full max-w-3xl rounded-[28px] border border-sf-border bg-sf-canvas/95 p-2 shadow-[0_40px_90px_-40px_rgba(0,0,0,0.85)] backdrop-blur-2xl animate-scaleUp focus:outline-none"
      >
        <SpotlightCard className="rounded-[20px] border border-sf-border bg-sf-surface/90 p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sf-action/30 bg-sf-action/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-sf-action">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {step === 'paid' ? 'Pembayaran terverifikasi' : prompt.feature}
              </span>
              <h2
                id="upgrade-modal-title"
                className="mt-3 text-xl font-black tracking-[-0.03em] text-sf-foreground sm:text-2xl"
              >
                {step === 'qris'
                  ? 'Scan QRIS untuk mengaktifkan membership'
                  : step === 'paid'
                    ? 'Membership kamu sudah aktif'
                    : prompt.title}
              </h2>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-sf-muted">
                {step === 'qris'
                  ? 'Bayar dengan aplikasi bank atau e-wallet apa pun yang mendukung QRIS. Status dicek otomatis.'
                  : step === 'paid'
                    ? `${selectedMeta.name} aktif selama 30 hari. Badge ${selectedTier === 'pro' ? '⚡ PRO' : '✦ PLUS'} sudah diterapkan ke akunmu.`
                    : prompt.description}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close upgrade dialog"
              className="shrink-0 rounded-xl border border-sf-border bg-sf-inset p-2 text-sf-muted transition-colors hover:text-sf-foreground active:scale-[0.97]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {step === 'summary' && (
            <>
              <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {PAID_PLAN_ORDER.map((tier) => {
                  const meta = TIER_META[tier];
                  const isSelected = selectedTier === tier;
                  const isCurrent = subscriptionTier === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setSelectedTier(tier)}
                      aria-pressed={isSelected}
                      className={`relative rounded-2xl border p-4 text-left transition-[transform,border-color,background-color,box-shadow] duration-200 active:scale-[0.99] ${
                        tier === 'pro'
                          ? 'border-sf-gold/45 bg-sf-gold/[0.06]'
                          : isSelected
                            ? 'border-sf-action/55 bg-sf-action/[0.07]'
                            : 'border-sf-border bg-sf-inset/60 hover:border-sf-border-strong'
                      } ${isSelected ? 'shadow-[0_0_26px_-12px_rgba(255,94,58,0.55)]' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-sf-foreground">
                          {tier === 'pro' ? '⚡ Pro' : '✦ Plus'}
                        </span>
                        {isCurrent && (
                          <span className="rounded-full bg-sf-emerald/15 px-1.5 py-0.5 text-[9px] font-bold text-sf-emerald-soft">
                            Paket aktif
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap items-baseline gap-x-1.5">
                        <span className="text-xl font-black tracking-tight text-sf-foreground">
                          {meta.priceLabel}
                        </span>
                        <span className="text-[10px] font-semibold text-sf-quiet">/ bulan</span>
                        <span className="text-[10px] text-sf-quiet">{meta.priceUsdLabel}</span>
                      </div>
                      <ul className="mt-2 space-y-1">
                        {PLAN_BULLETS[tier].map((bullet) => (
                          <li key={bullet} className="flex gap-1.5 text-[10.5px] leading-snug text-sf-muted">
                            <Check className="mt-0.5 h-3 w-3 shrink-0 text-sf-emerald-soft" aria-hidden="true" />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 rounded-2xl border border-sf-border bg-sf-inset/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-sf-foreground">
                    {selectedMeta.name} · 30 hari · QRIS
                  </p>
                  <p className="text-sm font-black text-sf-foreground">{selectedMeta.priceLabel}</p>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-sf-muted">
                  Membership software digital 30 hari, aktif otomatis setelah pembayaran QRIS terverifikasi.
                  Tidak ada pengiriman fisik, tidak ada saldo dompet digital, dan tidak ada top-up kredit.
                  Tidak ada biaya tambahan di luar harga yang tertera.
                </p>

                <label className="mt-3 flex items-start gap-2 rounded-xl border border-sf-border bg-sf-surface p-3">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(event) => setConsentAccepted(event.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[var(--sf-action)]"
                  />
                  <span className="text-[10.5px] leading-relaxed text-sf-muted">
                    Saya menyetujui{' '}
                    <Link href="/terms" className="font-semibold text-sf-action hover:underline">
                      Ketentuan Bertransaksi
                    </Link>
                    ,{' '}
                    <Link href="/terms" className="font-semibold text-sf-action hover:underline">
                      Kebijakan Pengembalian Dana (Refund)
                    </Link>
                    , dan memberikan persetujuan pemrosesan data transaksi melalui BAYAR GG QRIS.
                  </span>
                </label>

                {error && (
                  <p role="alert" className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-300">
                    {error}
                  </p>
                )}

                <Magnet className="mt-3 w-full">
                  <button
                    type="button"
                    onClick={() => void startCheckout()}
                    disabled={isProcessing || !consentAccepted}
                    className="sf-btn-primary w-full text-xs disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isProcessing
                      ? 'Membuat QRIS…'
                      : `Bayar via QRIS BAYAR GG · ${selectedMeta.priceLabel}`}
                  </button>
                </Magnet>
                <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-relaxed text-sf-quiet">
                  <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-sf-emerald-soft" aria-hidden="true" />
                  Secured by BAYAR GG (QRIS · verifikasi otomatis · PCI-DSS compliant)
                </p>
              </div>
            </>
          )}

          {step === 'qris' && checkout && (
            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-[240px_1fr]">
                <div className="flex flex-col items-center justify-center rounded-2xl border border-sf-border bg-white p-3">
                  {qrSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={qrSrc}
                      alt="QRIS BAYAR GG payment code"
                      width={240}
                      height={240}
                      className="h-[220px] w-[220px] rounded-lg object-contain"
                    />
                  ) : (
                    <div className="flex h-[220px] w-[220px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center">
                      <span className="text-3xl" aria-hidden="true">▦</span>
                      <p className="text-[11px] font-semibold text-slate-600">
                        QRIS tersedia di halaman BAYAR GG
                      </p>
                    </div>
                  )}
                  <p className="mt-2 text-center text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                    QRIS · BAYAR GG
                  </p>
                </div>

                <div className="min-w-0 space-y-3">
                  <div className="rounded-2xl border border-sf-border bg-sf-inset/60 p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-sf-quiet">
                      Nominal transfer
                    </p>
                    <p className="mt-1 text-2xl font-black tracking-tight text-sf-foreground">
                      {formatIdr(checkout.final_amount_idr)}
                    </p>
                    <p className="mt-1 text-[10.5px] leading-relaxed text-sf-muted">
                      Pastikan nominal transfer sesuai hingga 3 digit terakhir agar terverifikasi otomatis.
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-sf-border bg-sf-inset/60 p-3">
                    <span className="inline-flex items-center gap-2 text-[11px] font-semibold text-sf-foreground">
                      <LivePulseDot tone={isExpired ? 'amber' : 'emerald'} />
                      {isExpired ? 'QRIS kedaluwarsa' : 'Menunggu pembayaran QRIS...'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-sf-foreground">
                      <Clock className="h-3.5 w-3.5 text-sf-muted" aria-hidden="true" />
                      {formatCountdown(secondsLeft)}
                    </span>
                  </div>

                  <div className="rounded-xl border border-sf-border bg-sf-surface px-3 py-2">
                    <p className="truncate font-mono text-[10px] text-sf-quiet">
                      {checkout.order_id}
                    </p>
                    <p className="truncate font-mono text-[10px] text-sf-quiet">
                      Invoice: {checkout.invoice}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2">
                    {checkout.payment_url && (
                      <a
                        href={checkout.payment_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="sf-btn-secondary h-10 w-full text-xs"
                      >
                        Buka Halaman QRIS BAYAR GG
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => void manualCheck()}
                      disabled={isChecking}
                      className="sf-btn-primary h-10 w-full text-xs disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isChecking ? 'Memeriksa status…' : 'Saya Sudah Bayar / Cek Status'}
                    </button>
                    <button
                      type="button"
                      onClick={resetCheckout}
                      className="text-[11px] font-semibold text-sf-muted underline-offset-2 hover:text-sf-foreground hover:underline"
                    >
                      Ganti paket atau metode pembayaran
                    </button>
                  </div>
                </div>
              </div>

              {paymentStatus !== 'pending' && paymentStatus !== 'paid' && (
                <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-300">
                  Status QRIS: {paymentStatus}. Buat kode baru dari tombol “Ganti paket” jika sudah kedaluwarsa.
                </p>
              )}

              {error && (
                <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-300">
                  {error}
                </p>
              )}

              <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-sf-quiet">
                <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-sf-emerald-soft" aria-hidden="true" />
                Pembayaran diproses oleh BAYAR GG. SkillForge tidak menyimpan data kartu atau kredensial perbankanmu.
              </p>
            </div>
          )}

          {step === 'paid' && (
            <div className="mt-6 flex flex-col items-center rounded-3xl border border-sf-emerald/30 bg-sf-emerald/[0.08] px-5 py-8 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full border border-sf-emerald/40 bg-sf-emerald/15 text-sf-emerald-soft">
                <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-black text-sf-foreground">
                Pembayaran QRIS terverifikasi
              </h3>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-sf-muted">
                {selectedTier === 'pro' ? '⚡ PRO' : '✦ PLUS'} sudah aktif di akunmu. Membership berlaku 30 hari
                dan badge baru langsung terlihat di profil, proyek, serta lamaranmu.
              </p>
              <div className="mt-4 grid w-full max-w-sm gap-2 rounded-2xl border border-sf-border bg-sf-surface p-3 text-left text-[11px]">
                <div className="flex justify-between gap-3">
                  <span className="text-sf-muted">Order ID</span>
                  <span className="truncate font-mono text-sf-foreground">{checkout?.order_id || '-'}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-sf-muted">Total</span>
                  <span className="font-bold text-sf-foreground">
                    {formatIdr(checkout?.final_amount_idr ?? selectedMeta.priceIdr)}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-sf-muted">Metode</span>
                  <span className="font-semibold text-sf-foreground">QRIS via BAYAR GG</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="sf-btn-primary mt-4 h-10 min-w-40 text-xs"
              >
                Selesai
              </button>
            </div>
          )}

          <div className="mt-4 flex items-center justify-between gap-3 border-t border-sf-border pt-3">
            <p className="text-[10px] text-sf-quiet">Paket aktif: {tierLabel(subscriptionTier)}</p>
            <Link href="/contact" className="text-[10px] font-semibold text-sf-action hover:underline">
              Butuh bantuan pembayaran?
            </Link>
          </div>
        </SpotlightCard>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : null;
}
