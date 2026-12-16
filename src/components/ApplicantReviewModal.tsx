'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ApplicationWithDetails, ApplicationStatus } from '@/types/database';
import { dataService, getWhatsAppChatUrl, describeApplicationError } from '@/lib/supabaseClient';
import { SmartMatchBadge } from './SmartMatchBadge';
import { StatusBadge } from './ui/StatusBadge';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { TierBadge } from '@/components/subscription/TierBadge';
import { applicationTier, isApplicationPro } from '@/lib/subscription';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { sanitizeExternalHref } from '@/lib/safeUrl';
import { useLanguage } from '@/context/LanguageContext';
import { getLocaleTag, translateStatus } from '@/lib/i18n';
import {
  X,
  Check,
  CheckCircle,
  XCircle,
  ExternalLink,
  GraduationCap,
  Calendar,
  SlidersHorizontal,
  MessageSquare,
  User,
  Bookmark,
  Phone,
  AlertCircle,
  Loader2,
  RotateCcw,
} from 'lucide-react';

export interface ApplicantReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: ApplicationWithDetails | null;
  onStatusUpdated: (newStatus: ApplicationStatus) => void;
}

export function ApplicantReviewModal({
  isOpen,
  onClose,
  application,
  onStatusUpdated,
}: ApplicantReviewModalProps) {
  const { language, isId } = useLanguage();
  const [isUpdating, setIsUpdating] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState<ApplicationStatus | null>(null);
  const [currentStatus, setCurrentStatus] = useState<ApplicationStatus>(application?.status || 'Pending');
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [showChangeDecision, setShowChangeDecision] = useState(false);
  const [pendingChange, setPendingChange] = useState<ApplicationStatus | null>(null);
  const confirmationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (application?.status) {
      setCurrentStatus(application.status);
    }
  }, [application?.status]);

  useEffect(() => {
    if (!isOpen) {
      setConfirmation(null);
      setActionError(null);
      setShowChangeDecision(false);
      setPendingChange(null);
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', handleKeyDown);
    dialogRef.current?.focus();
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (confirmationTimer.current) clearTimeout(confirmationTimer.current);
    };
  }, []);

  if (!isOpen || !application) return null;

  const applicant = application.applicant;
  const role = application.role;
  const project = application.project;
  const proApplicant = isApplicationPro(application);
  const candidateTier = applicationTier(application);
  const proMatch = calculateSkillMatch(
    applicant?.skill_tags || [],
    role?.required_skills || []
  );
  const ringCircumference = 2 * Math.PI * 18;

  const isAccepted = currentStatus === 'Accepted';
  const isShortlisted = currentStatus === 'Shortlisted';
  const isDecided = isAccepted || currentStatus === 'Declined' || currentStatus === 'Rejected';
  const isContactUnlocked = isAccepted || isShortlisted;

  const handleUpdateStatus = async (status: ApplicationStatus) => {
    if (isUpdating) return;
    try {
      setIsUpdating(true);
      setUpdatingStatus(status);
      setActionError(null);
      await dataService.updateApplicationStatus(application.id, status);
      setCurrentStatus(status);
      setShowChangeDecision(false);
      setPendingChange(null);
      onStatusUpdated(status);

      const messages: Partial<Record<ApplicationStatus, string>> = isId
        ? {
            Shortlisted:
              'Ditandai sebagai Terpilih — kontak dan utas pesan terbuka. Peran tetap terbuka hingga kamu menerima kandidat.',
            Accepted: 'Kandidat diterima — peran kini terisi dan kanal kontak sudah terbuka.',
            Declined: 'Lamaran ditolak. Peran tetap terbuka untuk kandidat lain.',
          }
        : {
            Shortlisted:
              'Marked as Shortlisted — contact and message thread unlocked. The role stays open until you accept someone.',
            Accepted: 'Candidate accepted — the role is now filled and contact channels are unlocked.',
            Declined: 'Application declined. The role stays open for other candidates.',
          };
      setConfirmation(
        messages[status] ||
          (isId
            ? `Status diperbarui menjadi ${translateStatus(status, language)}.`
            : `Status updated to ${status}.`)
      );
      if (confirmationTimer.current) clearTimeout(confirmationTimer.current);
      confirmationTimer.current = setTimeout(() => setConfirmation(null), 4500);
    } catch (err: unknown) {
      setActionError(describeApplicationError(err));
    } finally {
      setIsUpdating(false);
      setUpdatingStatus(null);
    }
  };

  const requestStatusChange = (status: ApplicationStatus) => {
    if (isDecided) {
      setPendingChange(status);
      return;
    }
    void handleUpdateStatus(status);
  };

  const whatsappUrl = applicant?.whatsapp_number
    ? getWhatsAppChatUrl(
        applicant.whatsapp_number,
        isAccepted
          ? isId
            ? `Halo ${applicant.full_name}, lamaranmu untuk "${role?.role_title}" di "${project?.title}" pada SkillForge telah kami terima.`
            : `Hi ${applicant.full_name}, we accepted your application for "${role?.role_title}" in "${project?.title}" on SkillForge.`
          : isId
            ? `Halo ${applicant.full_name}, lamaranmu untuk "${role?.role_title}" di "${project?.title}" pada SkillForge masuk daftar terpilih. Yuk diskusi lebih lanjut.`
            : `Hi ${applicant.full_name}, your application for "${role?.role_title}" in "${project?.title}" on SkillForge has been shortlisted. Let's talk.`
      )
    : '';

  return (
    <ModalPortal>
    <div className="fixed inset-0 z-[130] flex items-start justify-center overflow-y-auto overscroll-contain bg-[var(--bg-canvas)]/80 p-4 backdrop-blur-md animate-fadeIn sm:p-6" data-lenis-prevent>
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={
          isId
            ? `Tinjau lamaran dari ${applicant?.full_name || 'kandidat'}`
            : `Review application from ${applicant?.full_name || 'candidate'}`
        }
        className="my-auto bg-[var(--bg-surface)] rounded-3xl max-w-lg w-full max-h-[calc(100dvh-2rem)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden flex flex-col animate-scaleUp focus:outline-none"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[var(--bg-inset)]/60 border-b border-[var(--border-subtle)] flex shrink-0 items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <StatusBadge status={currentStatus} size="sm" />
            </div>
            <h3 className="text-lg font-medium text-[var(--text-primary)] mt-1.5">
              {role?.role_title || (isId ? 'Kandidat Peran' : 'Role Candidate')}
            </h3>
            <p className="text-xs text-slate-400 truncate">{project?.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isId ? 'Tutup dialog tinjauan' : 'Close review dialog'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-6" data-lenis-prevent>
          {/* Candidate Profile Header */}
          <div className="p-4 rounded-2xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] flex items-start gap-3.5">
            <div
              className={`w-12 h-12 rounded-2xl bg-sf-raised text-sf-foreground font-semibold flex items-center justify-center text-lg shrink-0 ${
                candidateTier === 'pro'
                  ? 'ring-2 ring-amber-400'
                  : candidateTier === 'plus'
                    ? 'ring-1 ring-[#FF5E3A]/60'
                    : ''
              }`}
            >
              {applicant?.full_name?.charAt(0) || <User className="w-6 h-6" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-semibold text-[var(--text-primary)] text-base truncate">
                  {applicant?.full_name || (isId ? 'Mahasiswa Anonim' : 'Anonymous Student')}
                </h4>
                <div className="flex shrink-0 items-center gap-1.5">
                  <TierBadge tier={candidateTier} proAsBuilder />
                  {applicant?.university && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/20 shrink-0">
                      {applicant.university.short_name}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400 mt-0.5">
                <GraduationCap className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span>{applicant?.major || (isId ? 'Belum diisi' : 'Undeclared')}</span>
                {applicant?.cohort_year && (
                  <>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span>
                      {isId ? `Angkatan ${applicant.cohort_year}` : `Class of ${applicant.cohort_year}`}
                    </span>
                  </>
                )}
              </div>
              {(() => {
                const safePortfolioHref = sanitizeExternalHref(applicant?.portfolio_url);
                if (!safePortfolioHref) return null;
                return (
                  <a
                    href={safePortfolioHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300 mt-2"
                  >
                    <ExternalLink className="w-3 h-3" />
                    {isId ? 'Portofolio / GitHub:' : 'Portfolio / GitHub:'} {applicant?.portfolio_url}
                  </a>
                );
              })()}
            </div>
          </div>

          {/* Unlocked Contact Details (Shortlisted or Accepted) */}
          {isContactUnlocked && (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
              <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs">
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                <span>
                  {isAccepted
                    ? isId
                      ? 'Kontak terbuka — kandidat sudah bergabung di timmu.'
                      : 'Contact details unlocked — candidate is on your team.'
                    : isId
                      ? 'Terpilih — detail kontak terbuka untuk koordinasi.'
                      : 'Shortlisted — contact details unlocked for coordination.'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {isId ? `Chat di WhatsApp (${applicant?.whatsapp_number})` : `Chat on WhatsApp (${applicant?.whatsapp_number})`}
                  </a>
                ) : (
                  <span className="text-xs text-slate-300">
                    {isId
                      ? 'Kontak langsung aktif melalui utas pesan tim di aplikasi.'
                      : 'Direct contact active via the in-app team thread.'}
                  </span>
                )}
                {applicant?.telegram_handle && (
                  <span className="px-2.5 py-1 rounded-lg bg-sky-500/20 text-sky-300 border border-sky-500/30 text-xs font-semibold">
                    Telegram: {applicant.telegram_handle}
                  </span>
                )}
              </div>
            </div>
          )}

          {proApplicant && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/45 bg-amber-500/[0.07] p-3.5">
              <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
                <svg viewBox="0 0 44 44" className="h-12 w-12 -rotate-90" aria-hidden="true">
                  <circle cx="22" cy="22" r="18" fill="none" stroke="currentColor" strokeWidth="3" className="text-sf-border" />
                  <circle
                    cx="22"
                    cy="22"
                    r="18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    className="text-amber-400"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringCircumference * (1 - proMatch.scorePercentage / 100)}
                  />
                </svg>
                <span className="absolute font-mono text-[10px] font-bold tabular-nums text-amber-300">
                  {proMatch.scorePercentage}%
                </span>
              </div>
              <div>
                <p className="text-xs font-medium text-[var(--sf-gold)]">
                  {isId ? 'Pelamar Prioritas Pro' : 'Priority Pro applicant'}
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-sf-muted">
                  {isId ? (
                    <>
                      Disematkan di atas. <strong className="text-amber-300">Kecocokan Prioritas Utama</strong> — tinjau kandidat ini lebih dulu.
                    </>
                  ) : (
                    <>
                      Pinned to the top. <strong className="text-amber-300">Top Priority Match</strong> — review this candidate first.
                    </>
                  )}
                </p>
              </div>
            </div>
          )}

          {/* Skill Compatibility Indicator */}
          <div className="p-4 rounded-2xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--sf-action)]" />
                {isId ? 'Skor Kecocokan Skill' : 'Compatibility Match Score'}
              </span>
              <SmartMatchBadge
                userSkills={applicant?.skill_tags || []}
                requiredSkills={role?.required_skills || []}
                compact
              />
            </div>
            <SmartMatchBadge
              userSkills={applicant?.skill_tags || []}
              requiredSkills={role?.required_skills || []}
              showBreakdown
            />
          </div>

          {/* Pitch Note */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
              <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
              {isId ? 'Catatan Pengajuan Pelamar:' : 'Applicant Pitch Note:'}
            </div>
            <div className="p-4 rounded-2xl bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
              {application.message}
            </div>
            <span className="text-[11px] text-slate-500 flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {isId ? 'Dikirim' : 'Submitted'}{' '}
              {new Date(application.created_at).toLocaleDateString(getLocaleTag(language))}
            </span>
          </div>

          {/* Decision Actions */}
          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3">
            {confirmation && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-200"
              >
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{confirmation}</span>
              </div>
            )}
            {actionError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-800/70 bg-rose-950/50 px-3 py-2 text-xs font-semibold text-rose-200"
              >
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{actionError}</span>
              </div>
            )}

            {isDecided && !showChangeDecision ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-400">
                  {isId ? 'Keputusan dikunci sebagai ' : 'Decision locked as '}
                  <strong className="text-white">
                    {translateStatus(currentStatus === 'Rejected' ? 'Declined' : currentStatus, language)}
                  </strong>
                  .
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3.5 py-2 text-xs font-semibold text-slate-400 hover:text-white hover:bg-[var(--bg-elevated)] rounded-xl transition-colors cursor-pointer"
                  >
                    {isId ? 'Tutup' : 'Close'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowChangeDecision(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/10 text-[var(--sf-gold)] border border-amber-500/30 hover:bg-amber-500/20 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {isId ? 'Ubah Keputusan' : 'Change Decision'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                {isDecided && (
                  <p className="text-[11px] text-amber-300/90">
                    {isId
                      ? 'Mengubah keputusan yang sudah dikunci akan memberi tahu pelamar.'
                      : 'Changing a locked decision will notify the applicant.'}
                  </p>
                )}
                {pendingChange && (
                  <div
                    role="alert"
                    className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-100"
                  >
                    <p>
                      {isId ? (
                        <>
                          Ubah keputusan dari{' '}
                          <strong>
                            {translateStatus(currentStatus === 'Rejected' ? 'Declined' : currentStatus, language)}
                          </strong>{' '}
                          menjadi{' '}
                          <strong>
                            {translateStatus(pendingChange === 'Rejected' ? 'Declined' : pendingChange, language)}
                          </strong>
                          ? Pelamar akan diberi tahu dan status peran akan diperbarui.
                        </>
                      ) : (
                        <>
                          Change this decision from <strong>{currentStatus === 'Rejected' ? 'Declined' : currentStatus}</strong> to{' '}
                          <strong>{pendingChange === 'Rejected' ? 'Declined' : pendingChange}</strong>? The applicant will be notified and the role state will update.
                        </>
                      )}
                    </p>
                    <div className="mt-2 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setPendingChange(null)}
                        className="px-3 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 font-semibold transition-colors cursor-pointer"
                      >
                        {isId ? 'Pertahankan keputusan' : 'Keep current decision'}
                      </button>
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => handleUpdateStatus(pendingChange)}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 text-black font-bold hover:bg-amber-400 transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        {isId ? 'Konfirmasi perubahan' : 'Confirm change'}
                      </button>
                    </div>
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => (isDecided ? setShowChangeDecision(false) : onClose())}
                    className="px-3.5 py-2 text-xs font-semibold text-slate-400 hover:text-white hover:bg-[var(--bg-elevated)] rounded-xl transition-colors cursor-pointer"
                  >
                    {isDecided ? (isId ? 'Batal' : 'Cancel') : isId ? 'Tutup' : 'Close'}
                  </button>
                  <button
                    type="button"
                    disabled={isUpdating || isShortlisted}
                    onClick={() => requestStatusChange('Shortlisted')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--sf-action)]/10 text-[var(--sf-action)] border border-[var(--sf-action)]/30 hover:bg-[var(--sf-action)]/20 text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {updatingStatus === 'Shortlisted' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isShortlisted ? (
                      <Check className="w-3.5 h-3.5 sf-check-pop" />
                    ) : (
                      <Bookmark className="w-3.5 h-3.5" />
                    )}
                    {updatingStatus === 'Shortlisted'
                      ? isId
                        ? 'Memilih...'
                        : 'Shortlisting...'
                      : isShortlisted
                        ? isId
                          ? 'Terpilih'
                          : 'Shortlisted'
                        : isId
                          ? 'Pilih (Shortlist)'
                          : 'Shortlist'}
                  </button>
                  <button
                    type="button"
                    disabled={isUpdating || currentStatus === 'Declined'}
                    onClick={() => requestStatusChange('Declined')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] hover:bg-rose-500/20 hover:text-rose-400 text-[var(--text-secondary)] text-xs font-semibold border border-[var(--border-subtle)] hover:border-rose-500/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {updatingStatus === 'Declined' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5" />
                    )}
                    {updatingStatus === 'Declined'
                      ? isId
                        ? 'Menolak...'
                        : 'Declining...'
                      : currentStatus === 'Declined'
                        ? isId
                          ? 'Ditolak'
                          : 'Declined'
                        : isId
                          ? 'Tolak'
                          : 'Decline'}
                  </button>
                  <button
                    type="button"
                    disabled={isUpdating || isAccepted}
                    onClick={() => requestStatusChange('Accepted')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {updatingStatus === 'Accepted' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle className="w-3.5 h-3.5" />
                    )}
                    {updatingStatus === 'Accepted'
                      ? isId
                        ? 'Menerima...'
                        : 'Accepting...'
                      : isAccepted
                        ? isId
                          ? 'Diterima'
                          : 'Accepted'
                        : isId
                          ? 'Terima Kandidat'
                          : 'Accept Candidate'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
    </ModalPortal>
  );
}
