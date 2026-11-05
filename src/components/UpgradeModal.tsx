'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { SubscriptionTier } from '@/types/database';
import { TIER_META, type TierMeta } from '@/lib/subscription';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/ToastProvider';
import { Magnet } from '@/components/react-bits/Magnet';
import { SpotlightCard } from '@/components/react-bits/SpotlightCard';
import type { UpgradePrompt } from '@/components/subscription/SubscriptionContext';

interface UpgradeModalProps {
  prompt: UpgradePrompt | null;
  onClose: () => void;
}

const PLAN_ORDER: SubscriptionTier[] = ['free', 'plus', 'pro'];

const PLAN_BULLETS: Record<SubscriptionTier, string[]> = {
  free: ['Browse every campus, project, and student', '2 active applications · 1 project · 2 roles'],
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

const PAYMENT_METHODS = [
  { id: 'qris', label: 'QRIS', hint: 'Scan any campus wallet' },
  { id: 'gopay', label: 'GoPay', hint: 'Instant student checkout' },
  { id: 'card', label: 'Card', hint: 'Visa / Mastercard' },
] as const;

type PaymentMethod = (typeof PAYMENT_METHODS)[number]['id'];

export function UpgradeModal({ prompt, onClose }: UpgradeModalProps) {
  const { subscriptionTier, upgradeSubscription } = useAuth();
  const { notify } = useToast();
  const [selectedTier, setSelectedTier] = useState<Exclude<SubscriptionTier, 'free'>>('plus');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('qris');
  const [isProcessing, setIsProcessing] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!prompt) return;
    setSelectedTier(prompt.recommendedTier ?? (subscriptionTier === 'pro' ? 'pro' : 'plus'));
    setPaymentMethod('qris');
    setIsProcessing(false);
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

  const selectedMeta: TierMeta = useMemo(() => TIER_META[selectedTier], [selectedTier]);

  if (!prompt) return null;

  const commitTier = async (tier: SubscriptionTier) => {
    try {
      setIsProcessing(true);
      await upgradeSubscription(tier);
      notify({
        title:
          tier === 'free'
            ? 'Switched to Campus Explorer'
            : `${tier === 'pro' ? '⚡ Pro' : '✦ Plus'} unlocked`,
        description:
          tier === 'free'
            ? 'Limits are back on. You can switch again any time from Pricing.'
            : `${TIER_META[tier].name} is live across your account.`,
        tone: 'success',
      });
      onClose();
    } catch (err) {
      notify({
        title: 'Could not change plan',
        description: err instanceof Error ? err.message : 'Please try again.',
        tone: 'error',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const content = (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-md animate-fadeIn"
      role="presentation"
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

          <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
            {PLAN_ORDER.map((tier) => {
              const meta = TIER_META[tier];
              const isSelected = tier !== 'free' && selectedTier === tier;
              const isCurrent = subscriptionTier === tier;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => {
                    if (tier === 'free') {
                      void commitTier('free');
                      return;
                    }
                    setSelectedTier(tier);
                  }}
                  aria-pressed={isSelected}
                  className={`relative rounded-2xl border p-3.5 text-left transition-[transform,border-color,background-color,box-shadow] duration-200 active:scale-[0.99] ${
                    tier === 'pro'
                      ? 'border-sf-gold/45 bg-sf-gold/[0.06]'
                      : isSelected
                        ? 'border-sf-action/55 bg-sf-action/[0.07]'
                        : 'border-sf-border bg-sf-inset/60 hover:border-sf-border-strong'
                  } ${isSelected ? 'shadow-[0_0_26px_-12px_rgba(255,107,74,0.55)]' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-sf-foreground">
                      {tier === 'pro' ? '⚡ Pro' : tier === 'plus' ? '✦ Plus' : 'Free'}
                    </span>
                    <span className="font-mono text-xs font-bold tabular-nums text-sf-foreground">
                      {meta.price === 0 ? '$0' : `${meta.priceLabel}/mo`}
                    </span>
                  </div>
                  {isCurrent && (
                    <span className="mt-1 inline-flex rounded-full bg-sf-emerald/15 px-1.5 py-0.5 text-[9px] font-bold text-sf-emerald-soft">
                      Current plan
                    </span>
                  )}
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

          <div className="mt-4 rounded-2xl border border-sf-border bg-sf-inset/60 p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-sf-quiet">
              Simulated student payment · {selectedMeta.name}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {PAYMENT_METHODS.map((method) => (
                <button
                  key={method.id}
                  type="button"
                  aria-pressed={paymentMethod === method.id}
                  onClick={() => setPaymentMethod(method.id)}
                  className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                    paymentMethod === method.id
                      ? 'border-sf-action/50 bg-sf-action/10 text-sf-foreground'
                      : 'border-sf-border bg-sf-surface text-sf-muted hover:text-sf-foreground'
                  }`}
                >
                  <span className="block text-[11px] font-bold">{method.label}</span>
                  <span className="block text-[9px] text-sf-quiet">{method.hint}</span>
                </button>
              ))}
            </div>

            <Magnet className="mt-3 w-full">
              <button
                type="button"
                onClick={() => void commitTier(selectedTier)}
                disabled={isProcessing}
                className="sf-btn-primary w-full text-xs disabled:opacity-60"
              >
                {isProcessing
                  ? 'Activating…'
                  : subscriptionTier === selectedTier
                    ? `Keep ${selectedMeta.shortLabel} · ${selectedMeta.priceLabel}/mo`
                    : `Simulate payment · ${selectedMeta.priceLabel}/mo`}
              </button>
            </Magnet>
            <p className="mt-2 flex items-center gap-1.5 text-[10px] text-sf-quiet">
              <ShieldCheck className="h-3 w-3 text-sf-emerald-soft" aria-hidden="true" />
              Demo checkout — no real charge. Switch back to Free at any time.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-sf-border pt-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-sf-quiet">
                Instant demo switch
              </p>
              <p className="mt-0.5 text-[11px] text-sf-muted">
                QA / reviewer shortcut — applies everywhere with no reload.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PLAN_ORDER.map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => void commitTier(tier)}
                  disabled={isProcessing || subscriptionTier === tier}
                  className={`rounded-xl border px-2.5 py-1.5 text-[10px] font-bold transition-transform active:scale-[0.97] disabled:opacity-50 ${
                    subscriptionTier === tier
                      ? 'border-sf-emerald/40 bg-sf-emerald/10 text-sf-emerald-soft'
                      : 'border-sf-border bg-sf-inset text-sf-muted hover:text-sf-foreground'
                  }`}
                >
                  {tier === 'free' ? 'Free' : tier === 'plus' ? 'Plus $2' : 'Pro $5'}
                </button>
              ))}
            </div>
          </div>
        </SpotlightCard>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : null;
}
