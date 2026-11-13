'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { Check, ShieldCheck, Sparkles, X } from 'lucide-react';
import type { SubscriptionTier } from '@/types/database';
import { TIER_META, tierLabel } from '@/lib/subscription';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/ToastProvider';
import { Magnet } from '@/components/react-bits/Magnet';
import { SpotlightCard } from '@/components/react-bits/SpotlightCard';
import { supabase } from '@/lib/supabaseClient';
import type { UpgradePrompt } from '@/components/subscription/SubscriptionContext';

interface UpgradeModalProps {
  prompt: UpgradePrompt | null;
  onClose: () => void;
}

type PaidTier = Exclude<SubscriptionTier, 'free'>;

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

function loadSnapScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') return reject(new Error('Browser unavailable.'));
    if (window.snap) return resolve();

    const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY;
    if (!clientKey) {
      reject(new Error('Midtrans client key belum dikonfigurasi.'));
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>('script[data-midtrans-snap]');
    if (existing) {
      if (window.snap) return resolve();
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Snap.js gagal dimuat.')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src =
      process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === 'true'
        ? 'https://app.midtrans.com/snap/snap.js'
        : 'https://app.sandbox.midtrans.com/snap/snap.js';
    script.setAttribute('data-client-key', clientKey);
    script.dataset.midtransSnap = 'true';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Snap.js gagal dimuat.'));
    document.body.appendChild(script);
  });
}

export function UpgradeModal({ prompt, onClose }: UpgradeModalProps) {
  const { subscriptionTier, refreshProfile } = useAuth();
  const { notify } = useToast();
  const [selectedTier, setSelectedTier] = useState<PaidTier>('plus');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const paidRef = useRef(false);

  useEffect(() => {
    if (!prompt) return;
    setSelectedTier(prompt.recommendedTier ?? (subscriptionTier === 'pro' ? 'pro' : 'plus'));
    setConsentAccepted(false);
    setIsProcessing(false);
    setError(null);
    paidRef.current = false;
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

  const selectedMeta = useMemo(() => TIER_META[selectedTier], [selectedTier]);

  if (!prompt) return null;

  const verifyPayment = async (orderId: string) => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) throw new Error('Sesi login tidak ditemukan.');

    const response = await fetch(`/api/payments/status?order_id=${encodeURIComponent(orderId)}`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
      cache: 'no-store',
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(data?.error || 'Status pembayaran belum dapat diverifikasi.');
    }

    await refreshProfile();
    window.dispatchEvent(new Event('skillforge:payment-updated'));

    const status = data?.transaction?.status;
    const isPaid = status === 'settlement' || status === 'capture';

    notify({
      title: isPaid ? 'Pembayaran berhasil' : 'Pembayaran sedang diproses',
      description: isPaid
        ? `${selectedMeta.name} aktif selama 30 hari.`
        : 'Virtual account / e-wallet pending. Membership aktif otomatis setelah pembayaran terverifikasi.',
      tone: isPaid ? 'success' : 'info',
    });

    if (isPaid) {
      paidRef.current = true;
      onClose();
    }
  };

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
      if (!response.ok || !data?.token) {
        throw new Error(data?.error || 'Checkout Midtrans gagal dibuat.');
      }

      await loadSnapScript();
      if (!window.snap) {
        throw new Error('Midtrans Snap belum siap. Muat ulang halaman lalu coba lagi.');
      }
      const orderId = String(data.order_id);

      window.snap.pay(data.token, {
        onSuccess: () => {
          void verifyPayment(orderId)
            .catch((err) => {
              setError(err instanceof Error ? err.message : 'Verifikasi pembayaran gagal.');
            })
            .finally(() => setIsProcessing(false));
        },
        onPending: () => {
          void verifyPayment(orderId)
            .catch(() => undefined)
            .finally(() => setIsProcessing(false));
        },
        onError: () => {
          setError('Pembayaran gagal diproses oleh Midtrans. Silakan coba lagi.');
          setIsProcessing(false);
        },
        onClose: () => {
          if (!paidRef.current) setIsProcessing(false);
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout gagal diproses.');
      setIsProcessing(false);
    }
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
        aria-labelledby="upgrade-modal-title"
        tabIndex={-1}
        className="w-full max-w-3xl rounded-[28px] border border-sf-border bg-sf-canvas/95 p-2 shadow-[0_40px_90px_-40px_rgba(0,0,0,0.85)] backdrop-blur-2xl animate-scaleUp focus:outline-none"
      >
        <SpotlightCard className="rounded-[20px] border border-sf-border bg-sf-surface/90 p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sf-action/30 bg-sf-action/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-sf-action">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {prompt.feature}
              </span>
              <h2 id="upgrade-modal-title" className="mt-3 text-xl font-black tracking-[-0.03em] text-sf-foreground sm:text-2xl">
                {prompt.title}
              </h2>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-sf-muted">{prompt.description}</p>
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
                {selectedMeta.name} · 30 hari
              </p>
              <p className="text-sm font-black text-sf-foreground">{selectedMeta.priceLabel}</p>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-sf-muted">
              Membership software digital 30 hari, aktif langsung setelah pembayaran terverifikasi.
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
                , dan memberikan persetujuan pemrosesan data transaksi melalui Midtrans.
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
                  ? 'Membuka Midtrans…'
                  : `Bayar Sekarang / Pay with Midtrans · ${selectedMeta.priceLabel}`}
              </button>
            </Magnet>
            <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-relaxed text-sf-quiet">
              <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-sf-emerald-soft" aria-hidden="true" />
              Secured by Midtrans (PCI-DSS Compliant · QRIS · GoPay · DANA · ShopeePay · Virtual Account · 3D-Secure Card)
            </p>
          </div>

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
