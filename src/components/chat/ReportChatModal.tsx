'use client';

import React, { useState } from 'react';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { CHAT_REPORT_REASONS } from '@/lib/chatSecurity';
import { chatClient } from '@/lib/chatClient';
import { useToast } from '@/components/ui/ToastProvider';
import { useLanguage } from '@/context/LanguageContext';
import type { ChatReportReason } from '@/types/database';
import { Flag, X, ShieldAlert, Loader2 } from 'lucide-react';

interface ReportChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  conversationId: string;
  messageId?: string | null;
  messagePreview?: string | null;
  reportedName?: string | null;
}

const REPORT_REASONS_ID: Record<
  ChatReportReason,
  { label: string; description: string }
> = {
  scam_phishing: {
    label: 'Penipuan / Phishing',
    description: 'Tautan mencurigakan, pencurian kredensial, atau permintaan bayaran di muka.',
  },
  harassment: {
    label: 'Pelecehan',
    description: 'Perilaku kasar, mengancam, atau tidak menghormati.',
  },
  spam: {
    label: 'Spam',
    description: 'Promosi tanpa izin, banjir pesan berulang, atau penawaran di luar topik.',
  },
  unpaid_misleading_scope: {
    label: 'Skup Menyesatkan / Tidak Dibayar',
    description: 'Ketentuan peran berubah-ubah, biaya tersembunyi, atau deskripsi proyek tidak jujur.',
  },
};

export function ReportChatModal({
  isOpen,
  onClose,
  conversationId,
  messageId,
  messagePreview,
  reportedName,
}: ReportChatModalProps) {
  const reportDialogRef = useFocusTrap<HTMLDivElement>(isOpen, onClose);
  const { notify } = useToast();
  const { isId } = useLanguage();
  const [reason, setReason] = useState<ChatReportReason>('scam_phishing');
  const [details, setDetails] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await chatClient.reportChat({
        conversationId,
        messageId: messageId ?? null,
        reason,
        details: details.trim() || undefined,
      });
      notify({
        title: isId ? 'Laporan terkirim' : 'Report submitted',
        description: isId
          ? 'Tim Keamanan & Kepercayaan kami telah mencatat laporan ini untuk ditinjau.'
          : 'Our Trust & Safety team has logged this report for review.',
        tone: 'success',
      });
      setDetails('');
      onClose();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : isId
            ? 'Gagal mengirim laporan.'
            : 'Could not submit report.';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalPortal>
      <div
        ref={reportDialogRef}
        tabIndex={-1}
        className="fixed inset-0 z-[150] flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 animate-fadeIn"
        data-lenis-prevent
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-chat-title"
      >
        <div className="w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden text-[var(--text-primary)]">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-inset)]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-rose-500/15 border border-rose-500/30 text-[var(--sf-maroon)] flex items-center justify-center">
                <Flag className="w-4 h-4" />
              </div>
              <div>
                <h3 id="report-chat-title" className="text-sm font-bold text-[var(--text-primary)]">
                  {messageId
                    ? isId
                      ? 'Laporkan Pesan'
                      : 'Report Message'
                    : isId
                      ? 'Laporkan Percakapan'
                      : 'Report Conversation'}
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  {reportedName
                    ? isId
                      ? `Terkait ${reportedName}`
                      : `Regarding ${reportedName}`
                    : isId
                      ? 'Laporan Keamanan & Kepercayaan rahasia'
                      : 'Confidential Trust & Safety report'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={isId ? 'Tutup modal laporan' : 'Close report modal'}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {messagePreview && (
              <div className="rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] p-3 text-xs">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                  {isId ? 'Pesan dipilih' : 'Selected message'}
                </p>
                <p className="text-[var(--text-secondary)] line-clamp-3 whitespace-pre-wrap">
                  &ldquo;{messagePreview}&rdquo;
                </p>
              </div>
            )}

            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-[var(--text-primary)] mb-1">
                {isId ? 'Pilih alasan' : 'Select a reason'}
              </legend>
              {CHAT_REPORT_REASONS.map((option) => {
                const selected = reason === option.value;
                const localized = isId ? REPORT_REASONS_ID[option.value] : option;
                return (
                  <label
                    key={option.value}
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                      selected
                        ? 'border-rose-500/60 bg-rose-500/10'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="chat-report-reason"
                      value={option.value}
                      checked={selected}
                      onChange={() => setReason(option.value)}
                      className="mt-0.5 accent-rose-500"
                    />
                    <div className="space-y-0.5">
                      <span className="block text-xs font-semibold text-[var(--text-primary)]">
                        {localized.label}
                      </span>
                      <span className="block text-xs text-[var(--text-muted)] leading-snug">
                        {localized.description}
                      </span>
                    </div>
                  </label>
                );
              })}
            </fieldset>

            <div>
              <label
                htmlFor="chat-report-details"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
              >
                {isId ? 'Konteks tambahan' : 'Additional context'}{' '}
                <span className="font-normal text-[var(--text-muted)]">
                  {isId ? '(opsional)' : '(optional)'}
                </span>
              </label>
              <textarea
                id="chat-report-details"
                rows={3}
                maxLength={1000}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder={
                  isId
                    ? 'Bagikan detail relevan untuk membantu moderator memeriksa...'
                    : 'Share any relevant details to help moderators investigate...'
                }
                className="w-full rounded-xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-rose-500/40 resize-none"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl bg-rose-950/50 border border-rose-800/70 p-2.5 text-xs text-[var(--sf-maroon)]">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="sf-btn-secondary h-9 px-3.5 text-xs rounded-xl"
              >
                {isId ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-[var(--sf-foreground)] text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {isId ? 'Kirim Laporan' : 'Submit Report'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}
