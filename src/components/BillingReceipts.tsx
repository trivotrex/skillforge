'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { FileText, ShieldCheck, X } from 'lucide-react';
import type { PaymentTransaction } from '@/types/database';
import { HairlineBadge, HairlineCard } from '@/components/ui/hairline-primitives';
import { useLanguage } from '@/context/LanguageContext';
import { useFocusTrap } from '@/hooks/useFocusTrap';

const STATUS_LABELS_EN: Record<string, string> = {
  pending: 'Pending Payment',
  paid: 'Paid',
  settled: 'Paid',
  expired: 'Expired',
  failed: 'Failed',
  cancelled: 'Cancelled',
};

const STATUS_LABELS_ID: Record<string, string> = {
  pending: 'Menunggu Pembayaran',
  paid: 'Lunas',
  settled: 'Lunas',
  expired: 'Kedaluwarsa',
  failed: 'Gagal',
  cancelled: 'Dibatalkan',
};

const PAYMENT_LABELS: Record<string, string> = {
  qris: 'QRIS',
  qris_bayar_gg: 'QRIS',
  other_qris: 'QRIS',
};

function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function planName(plan: PaymentTransaction['plan_tier'], isId: boolean): string {
  if (isId) {
    return plan === 'plus'
      ? 'SkillForge Plus Membership - 30 Hari'
      : 'SkillForge Pro Membership - 30 Hari';
  }
  return plan === 'plus'
    ? 'SkillForge Plus Membership - 30 Days'
    : 'SkillForge Pro Membership - 30 Days';
}

export function BillingReceipts({ transactions }: { transactions: PaymentTransaction[] }) {
  const [selected, setSelected] = useState<PaymentTransaction | null>(null);
  const receiptDialogRef = useFocusTrap<HTMLDivElement>(Boolean(selected), () => setSelected(null));
  const { language } = useLanguage();
  const isId = language === 'id';
  const statusLabels = isId ? STATUS_LABELS_ID : STATUS_LABELS_EN;

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelected(null);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selected]);

  const receiptModal =
    selected && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={receiptDialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={isId ? 'Bukti Transaksi' : 'Billing Receipts'}
            className="fixed inset-0 z-[140] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-md animate-fadeIn"
            data-lenis-prevent
            onClick={(event) => {
              if (event.target === event.currentTarget) setSelected(null);
            }}
          >
            <div className="my-auto w-full max-w-lg overflow-hidden rounded-3xl border border-sf-border bg-sf-surface shadow-2xl animate-scaleUp">
              <div id="sf-receipt-print" className="space-y-4 p-5 text-sf-foreground">
                <div className="flex items-start justify-between border-b border-sf-border pb-3">
                  <div>
                    <p className="text-sm font-semibold text-sf-foreground">SkillForge</p>
                    <p className="text-xs text-sf-muted">skillforge.my.id</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-medium text-sf-quiet">
                      {isId ? 'Bukti Transaksi' : 'Transaction Receipt'}
                    </p>
                    <p className="font-mono text-xs text-sf-muted">
                      {selected.order_id}
                    </p>
                  </div>
                </div>

                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between gap-3">
                    <dt className="text-sf-muted">Merchant</dt>
                    <dd className="font-semibold text-sf-foreground">
                      SkillForge (skillforge.my.id)
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-sf-muted">Order ID</dt>
                    <dd className="font-mono font-semibold text-sf-foreground">
                      {selected.order_id}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-sf-muted">{isId ? 'Tanggal' : 'Date'}</dt>
                    <dd className="text-sf-foreground">
                      {new Date(selected.created_at).toLocaleString(isId ? 'id-ID' : 'en-US')}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-sf-muted">Item</dt>
                    <dd className="text-right text-sf-foreground">{planName(selected.plan_tier, isId)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-sf-muted">{isId ? 'Metode' : 'Method'}</dt>
                    <dd className="text-sf-foreground">
                      {selected.payment_method
                        ? PAYMENT_LABELS[selected.payment_method] || selected.payment_method
                        : 'QRIS'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-sf-muted">Status</dt>
                    <dd className="font-semibold text-sf-foreground">
                      {statusLabels[selected.status] || selected.status}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 border-t border-sf-border pt-2 text-sm">
                    <dt className="font-bold text-sf-foreground">Total</dt>
                    <dd className="font-semibold text-sf-foreground">
                      {formatIdr(selected.final_amount_idr ?? selected.amount_idr)}
                    </dd>
                  </div>
                </dl>

                <p className="border-t border-sf-border pt-3 text-xs leading-relaxed text-sf-quiet">
                  {isId
                    ? 'Membership software digital 30 hari. Tidak ada biaya tambahan. Bantuan transaksi: na.bonafena@gmail.com (Senin–Jumat, 09.00–18.00 WIB).'
                    : '30-day digital software membership. No hidden fees. Transaction support: na.bonafena@gmail.com (Mon–Fri, 09:00–18:00 WIB).'}
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-sf-border bg-sf-inset px-5 py-3">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sf-border bg-sf-surface px-3 text-xs font-semibold text-sf-muted"
                >
                  <X className="h-3.5 w-3.5" />
                  {isId ? 'Tutup' : 'Close'}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="sf-btn-primary inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {isId ? 'Cetak / Simpan PDF' : 'Print / Save PDF'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-sf-foreground sm:text-lg">
            <FileText className="h-5 w-5 text-sf-action" aria-hidden="true" />
            {isId ? 'Tagihan & Keanggotaan' : 'Billing & Membership'}
          </h2>
          <p className="mt-1 text-xs text-sf-muted">
            {isId
              ? 'Riwayat transaksi disimpan minimal 24 bulan untuk arsip audit.'
              : 'Transaction history is retained for at least 24 months.'}
          </p>
        </div>
        <HairlineBadge>
          <ShieldCheck className="h-3 w-3" />
          {isId ? 'QRIS Terverifikasi' : 'QRIS Secured'}
        </HairlineBadge>
      </div>

      {transactions.length === 0 ? (
        <p className="rounded-xl border border-dashed border-sf-border p-4 text-center text-xs text-sf-muted">
          {isId
            ? 'Belum ada transaksi. Bukti pembayaran akan muncul di sini setelah checkout QRIS.'
            : 'No transactions yet. Payment receipts will appear here after QRIS checkout.'}
        </p>
      ) : (
        <HairlineCard innerClassName="divide-y divide-[var(--border-subtle)]">
          {transactions.map((transaction) => (
            <div
              key={transaction.id}
              className="flex flex-col gap-2 p-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-sf-foreground">
                  {planName(transaction.plan_tier, isId)}
                </p>
                <p className="mt-0.5 truncate font-mono text-xs text-sf-quiet">
                  {transaction.order_id}
                </p>
                <p className="mt-0.5 text-xs text-sf-muted">
                  {new Date(transaction.created_at).toLocaleString(isId ? 'id-ID' : 'en-US')} ·{' '}
                  {formatIdr(transaction.final_amount_idr ?? transaction.amount_idr)} ·{' '}
                  {statusLabels[transaction.status] || transaction.status}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(transaction)}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-sf-border bg-sf-inset px-3 text-xs font-semibold text-sf-foreground transition-colors hover:border-sf-border-strong"
              >
                <FileText className="h-3.5 w-3.5" />
                {isId ? 'Lihat Bukti Transaksi' : 'View Transaction Receipt'}
              </button>
            </div>
          ))}
        </HairlineCard>
      )}

      {receiptModal}
    </div>
  );
}
