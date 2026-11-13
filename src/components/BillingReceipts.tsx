'use client';

import React, { useState } from 'react';
import { FileText, ShieldCheck, X } from 'lucide-react';
import type { PaymentTransaction } from '@/types/database';

const STATUS_LABELS: Record<string, string> = {
  pending: 'Menunggu Pembayaran',
  settlement: 'Lunas',
  capture: 'Lunas (3D-Secure)',
  expire: 'Kedaluwarsa',
  cancel: 'Dibatalkan',
  deny: 'Ditolak',
  refund: 'Dikembalikan',
};

const PAYMENT_LABELS: Record<string, string> = {
  qris: 'QRIS',
  other_qris: 'QRIS',
  gopay: 'GoPay',
  dana: 'DANA',
  shopeepay: 'ShopeePay',
  credit_card: 'Kartu Kredit / 3D-Secure',
  bank_transfer: 'Virtual Account',
  echannel: 'Mandiri Bill',
  mandiri_clickpay: 'Mandiri Clickpay',
};

function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function planName(plan: PaymentTransaction['plan_tier']): string {
  return plan === 'plus'
    ? 'SkillForge Plus Membership - 30 Hari'
    : 'SkillForge Pro Membership - 30 Hari';
}

export function BillingReceipts({ transactions }: { transactions: PaymentTransaction[] }) {
  const [selected, setSelected] = useState<PaymentTransaction | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-sf-foreground sm:text-lg">
            <FileText className="h-5 w-5 text-sf-action" aria-hidden="true" />
            Billing &amp; Membership
          </h2>
          <p className="mt-1 text-xs text-sf-muted">
            Riwayat transaksi disimpan minimal 24 bulan untuk audit Midtrans.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-sf-emerald/30 bg-sf-emerald/10 px-2.5 py-1 text-[10px] font-bold text-sf-emerald-soft">
          <ShieldCheck className="h-3 w-3" />
          Midtrans secured
        </span>
      </div>

      {transactions.length === 0 ? (
        <p className="rounded-xl border border-dashed border-sf-border p-4 text-center text-xs text-sf-muted">
          Belum ada transaksi. Bukti pembayaran akan muncul di sini setelah checkout Midtrans.
        </p>
      ) : (
        <div className="divide-y divide-sf-border overflow-hidden rounded-2xl border border-sf-border">
          {transactions.map((transaction) => (
            <div
              key={transaction.id}
              className="flex flex-col gap-2 p-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-sf-foreground">
                  {planName(transaction.plan_tier)}
                </p>
                <p className="mt-0.5 truncate font-mono text-[10px] text-sf-quiet">
                  {transaction.order_id}
                </p>
                <p className="mt-0.5 text-[11px] text-sf-muted">
                  {new Date(transaction.created_at).toLocaleString('id-ID')} ·{' '}
                  {formatIdr(transaction.amount_idr)} ·{' '}
                  {STATUS_LABELS[transaction.status] || transaction.status}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(transaction)}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-sf-border bg-sf-inset px-3 text-[11px] font-semibold text-sf-foreground transition-colors hover:border-sf-border-strong"
              >
                <FileText className="h-3.5 w-3.5" />
                Lihat Bukti Transaksi / Printable Receipt
              </button>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-[140] flex items-start justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-md sm:items-center"
          data-lenis-prevent
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
          }}
        >
          <div className="my-auto w-full max-w-lg overflow-hidden rounded-3xl border border-sf-border bg-sf-surface shadow-2xl">
            <div id="sf-receipt-print" className="space-y-4 p-5 text-sf-foreground">
              <div className="flex items-start justify-between border-b border-sf-border pb-3">
                <div>
                  <p className="text-sm font-black text-sf-foreground">SkillForge</p>
                  <p className="text-[10px] text-sf-muted">skillforge.my.id</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-sf-quiet">
                    Bukti Transaksi
                  </p>
                  <p className="font-mono text-[10px] text-sf-muted">
                    {selected.order_id}
                  </p>
                </div>
              </div>

              <dl className="space-y-2 text-[11px]">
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
                  <dt className="text-sf-muted">Tanggal</dt>
                  <dd className="text-sf-foreground">
                    {new Date(selected.created_at).toLocaleString('id-ID')}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-sf-muted">Item</dt>
                  <dd className="text-right text-sf-foreground">{planName(selected.plan_tier)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-sf-muted">Metode</dt>
                  <dd className="text-sf-foreground">
                    {selected.payment_type
                      ? PAYMENT_LABELS[selected.payment_type] || selected.payment_type
                      : 'Midtrans'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-sf-muted">Status</dt>
                  <dd className="font-semibold text-sf-foreground">
                    {STATUS_LABELS[selected.status] || selected.status}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 border-t border-sf-border pt-2 text-sm">
                  <dt className="font-bold text-sf-foreground">Total</dt>
                  <dd className="font-black text-sf-foreground">
                    {formatIdr(selected.amount_idr)}
                  </dd>
                </div>
              </dl>

              <p className="border-t border-sf-border pt-3 text-[9px] leading-relaxed text-sf-quiet">
                Membership software digital 30 hari. Tidak ada biaya tambahan. Bantuan transaksi:
                support@skillforge.my.id (Senin–Jumat, 09.00–18.00 WIB).
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-sf-border bg-sf-inset px-5 py-3">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sf-border bg-sf-surface px-3 text-xs font-semibold text-sf-muted"
              >
                <X className="h-3.5 w-3.5" />
                Tutup
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="sf-btn-primary inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold text-[#1b1208]"
              >
                <FileText className="h-3.5 w-3.5" />
                Cetak / Simpan PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
