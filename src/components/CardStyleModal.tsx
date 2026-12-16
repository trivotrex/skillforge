'use client';

import React, { useEffect, useState } from 'react';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { CheckCircle2, Crown, Loader2, Palette, QrCode, X } from 'lucide-react';
import type { ProjectWithRoles } from '@/types/database';
import {
  calculateCardStylePriceIdr,
  normalizeCardEffects,
  normalizeCardTheme,
  type CardEffectId,
  type CardThemeId,
} from '@/lib/cardThemes';
import { formatIdr } from '@/lib/pricing';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/components/ui/ToastProvider';
import { supabase } from '@/lib/supabaseClient';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { CardStylePicker } from '@/components/CardStylePicker';

interface CardStyleModalProps {
  isOpen: boolean;
  project: ProjectWithRoles | null;
  onClose: () => void;
  onApplied?: (projectId: string, cardTheme: CardThemeId, cardEffects: CardEffectId[]) => void;
}

export function CardStyleModal({
  isOpen,
  project,
  onClose,
  onApplied,
}: CardStyleModalProps) {
  const { isAdmin } = useAuth();
  const { isId } = useLanguage();
  const { notify } = useToast();
  const styleDialogRef = useFocusTrap<HTMLDivElement>(isOpen, onClose);

  const [theme, setTheme] = useState<CardThemeId>('default');
  const [effects, setEffects] = useState<CardEffectId[]>([]);
  const [consent, setConsent] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);
  const [appliedSuccess, setAppliedSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen || !project) return;
    setTheme(normalizeCardTheme(project.card_theme));
    setEffects(normalizeCardEffects(project.card_effects));
    setConsent(true);
    setError(null);
    setPaymentUrl(null);
    setPendingOrderId(null);
    setAppliedSuccess(false);
  }, [isOpen, project]);

  useEffect(() => {
    if (!isOpen || !project || !pendingOrderId || appliedSuccess) return;
    let cancelled = false;

    const pollStatus = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.access_token || cancelled) return;

        const res = await fetch(
          `/api/payments/status?order_id=${encodeURIComponent(pendingOrderId)}`,
          {
            headers: { Authorization: `Bearer ${session.access_token}` },
            cache: 'no-store',
          }
        );
        if (!res.ok || cancelled) return;
        const payload = (await res.json()) as { status?: string };
        if (payload.status === 'paid' || payload.status === 'settled') {
          setAppliedSuccess(true);
          setPendingOrderId(null);
          setPaymentUrl(null);
          onApplied?.(project.id, theme, effects);
          window.dispatchEvent(new Event('skillforge:payment-updated'));
          notify({
            title: isId ? 'Gaya kartu diaktifkan!' : 'Card style activated!',
            description: isId
              ? 'Pembayaran QRIS terverifikasi dan gaya kartu proyekmu sudah aktif.'
              : 'Your QRIS payment was verified and your project card style is live.',
            tone: 'success',
          });
          window.setTimeout(() => onClose(), 800);
        }
      } catch {
        // Ignore transient polling errors
      }
    };

    const intervalId = window.setInterval(() => {
      void pollStatus();
    }, 4000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [isOpen, project, pendingOrderId, appliedSuccess, theme, effects, onApplied, onClose, notify, isId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !project) return null;

  const totalIdr = calculateCardStylePriceIdr(theme, effects, { isAdmin });

  const handleApplyOrCheckout = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const accessToken = session?.access_token;

      if (!accessToken) {
        throw new Error(
          isId
            ? 'Silakan masuk untuk menerapkan atau membeli gaya kartu.'
            : 'Please sign in to apply or purchase card styles.'
        );
      }

      const res = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          paymentType: 'card_style',
          projectId: project.id,
          cardTheme: theme,
          cardEffects: effects,
          consentAccepted: consent || isAdmin || totalIdr === 0,
        }),
      });

      const payload = (await res.json()) as {
        error?: string;
        alreadyActive?: boolean;
        order_id?: string;
        paymentUrl?: string | null;
      };

      if (!res.ok) {
        throw new Error(payload.error || (isId ? 'Gagal menerapkan gaya kartu.' : 'Could not apply card style.'));
      }

      if (payload.alreadyActive || isAdmin || totalIdr === 0) {
        setAppliedSuccess(true);
        onApplied?.(project.id, theme, effects);
        notify({
          title: isAdmin
            ? isId
              ? 'Gaya kartu diterapkan (Gratis · Admin)'
              : 'Card style applied (Free · Admin)'
            : isId
              ? 'Gaya kartu diperbarui'
              : 'Card style updated',
          tone: 'success',
        });
        window.setTimeout(() => onClose(), 650);
        return;
      }

      if (payload.order_id) {
        setPendingOrderId(payload.order_id);
      }
      if (payload.paymentUrl) {
        setPaymentUrl(payload.paymentUrl);
        notify({
          title: isId ? 'Checkout QRIS siap' : 'QRIS checkout ready',
          description: isId
            ? 'Selesaikan pembayaran untuk mengaktifkan tema kartu & add-on FX.'
            : 'Complete payment to activate your card theme & FX add-ons.',
          tone: 'info',
        });
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : isId
            ? 'Gagal memperbarui gaya kartu.'
            : 'Could not update card style.';
      setError(message);
      notify({
        title: isId ? 'Gagal memperbarui gaya kartu' : 'Card style update failed',
        description: message,
        tone: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[160] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-md sm:p-6"
        data-lenis-prevent
        role="presentation"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div
          ref={styleDialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label={isId ? 'Sesuaikan gaya kartu proyek' : 'Customize project card style'}
          className="my-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
        >
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--sf-action)]/35 bg-[var(--sf-action-bg)]/12 text-[var(--sf-action)]">
                <Palette className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  {isId ? 'Sesuaikan Gaya Kartu' : 'Customize Card Style'}
                </h2>
                <p className="text-xs text-[var(--text-muted)] truncate max-w-md">
                  {project.title}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={isId ? 'Tutup modal gaya kartu' : 'Close card style modal'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain p-5">
            <CardStylePicker
              theme={theme}
              effects={effects}
              onChangeTheme={setTheme}
              onChangeEffects={setEffects}
              isAdmin={isAdmin}
              previewTitle={project.title}
              previewCategory={project.category}
              previewOfficial={Boolean(project.is_official)}
              previewOfficialLabel={project.official_label || (isId ? 'Resmi' : 'Official')}
            />

            {!isAdmin && totalIdr > 0 && (
              <label className="mt-4 flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  {isId
                    ? `Saya setuju dengan pembelian add-on digital sekali bayar (${formatIdr(totalIdr)} via QRIS) untuk kartu proyek ini.`
                    : `I agree to the one-time digital add-on purchase (${formatIdr(totalIdr)} via QRIS) for this project card.`}
                </span>
              </label>
            )}

            {paymentUrl && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs">
                <span className="font-medium text-[var(--text-primary)]">
                  {isId
                    ? 'Invoice QRIS dibuat. Buka checkout untuk menyelesaikan aktivasi.'
                    : 'QRIS invoice generated. Open checkout to complete activation.'}
                </span>
                <a
                  href={paymentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sf-btn-primary inline-flex h-8 items-center gap-1.5 px-3 text-xs"
                >
                  <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                  {isId ? 'Buka Checkout QRIS' : 'Open QRIS Checkout'}
                </a>
              </div>
            )}

            {appliedSuccess && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs font-medium text-[var(--sf-emerald-soft)]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                {isId ? 'Tema kartu & animasi diaktifkan!' : 'Card theme & animations activated!'}
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-[var(--sf-maroon)]"
              >
                {error}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-inset)]/50 px-5 py-3.5">
            <div className="text-xs text-[var(--text-secondary)]">
              {isAdmin ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--sf-emerald-soft)]">
                  <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                  {isId ? 'Gratis (Rp 0)' : 'Complimentary (Rp 0)'}
                </span>
              ) : (
                <span>
                  Total:{' '}
                  <strong className="font-mono tabular-nums text-[var(--text-primary)]">
                    {totalIdr > 0 ? formatIdr(totalIdr) : isId ? 'Rp 0 (Gratis)' : 'Rp 0 (Free)'}
                  </strong>
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {isId ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={isSubmitting || (!isAdmin && totalIdr > 0 && !consent)}
                onClick={() => void handleApplyOrCheckout()}
                className="sf-btn-primary inline-flex h-9 items-center gap-1.5 px-4 text-xs disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                {isAdmin || totalIdr === 0
                  ? isId
                    ? 'Terapkan Gaya Kartu'
                    : 'Apply Card Style'
                  : isId
                    ? `Buka via QRIS · ${formatIdr(totalIdr)}`
                    : `Unlock via QRIS · ${formatIdr(totalIdr)}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
