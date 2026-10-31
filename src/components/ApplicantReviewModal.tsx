'use client';

import React, { useState } from 'react';
import { ApplicationWithDetails, ApplicationStatus } from '@/types/database';
import { dataService, getWhatsAppChatUrl } from '@/lib/supabaseClient';
import { SmartMatchBadge } from './SmartMatchBadge';
import {
  X,
  CheckCircle,
  XCircle,
  ExternalLink,
  GraduationCap,
  Calendar,
  Sparkles,
  MessageSquare,
  User,
  Bookmark,
  Phone,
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
  const [isUpdating, setIsUpdating] = useState(false);
  const [currentStatus, setCurrentStatus] = useState<ApplicationStatus>(application?.status || 'Pending');

  React.useEffect(() => {
    if (application?.status) {
      setCurrentStatus(application.status);
    }
  }, [application?.status]);

  if (!isOpen || !application) return null;

  const applicant = application.applicant;
  const role = application.role;
  const project = application.project;

  const handleUpdateStatus = async (status: ApplicationStatus) => {
    try {
      setIsUpdating(true);
      await dataService.updateApplicationStatus(application.id, status);
      setCurrentStatus(status);
      onStatusUpdated(status);
    } catch (err: unknown) {
      alert(`Error updating status: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setIsUpdating(false);
    }
  };

  const isAccepted = currentStatus === 'Accepted';
  const whatsappUrl = applicant?.whatsapp_number
    ? getWhatsAppChatUrl(
        applicant.whatsapp_number,
        `Hi ${applicant.full_name}! We reviewed your application for "${role?.role_title}" in "${project?.title}" on SkillForge, and we are excited to have you on board!`
      )
    : '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030712]/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-[#0f172a] rounded-3xl max-w-lg w-full border border-[#1e2d4a] shadow-2xl overflow-hidden flex flex-col animate-scaleUp">
        {/* Header */}
        <div className="px-6 py-4 bg-[#0c1427]/60 border-b border-[#1e2d4a] flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-300 bg-blue-500/10 px-2.5 py-0.5 rounded-full border border-blue-500/20">
                Candidate Review
              </span>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                  currentStatus === 'Accepted'
                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                    : currentStatus === 'Shortlisted'
                    ? 'bg-sky-500/10 text-sky-300 border-sky-500/30'
                    : currentStatus === 'Declined'
                    ? 'bg-slate-800 text-slate-400 border-slate-700'
                    : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                }`}
              >
                {currentStatus}
              </span>
            </div>
            <h3 className="text-lg font-extrabold text-white mt-1.5">
              {role?.role_title || 'Role Candidate'}
            </h3>
            <p className="text-xs text-slate-400 truncate">{project?.title}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1e293b] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 overflow-y-auto max-h-[75vh]">
          {/* Candidate Profile Header */}
          <div className="p-4 rounded-2xl bg-[#0c1427] border border-[#1e2d4a] flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white font-black flex items-center justify-center text-lg shrink-0 shadow-lg shadow-blue-900/30">
              {applicant?.full_name?.charAt(0) || <User className="w-6 h-6" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h4 className="font-extrabold text-white text-base truncate">
                  {applicant?.full_name || 'Anonymous Student'}
                </h4>
                {applicant?.university && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/20">
                    {applicant.university.short_name}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                <GraduationCap className="w-3.5 h-3.5 text-blue-400" />
                {applicant?.major || 'Undeclared'} • Class of {applicant?.cohort_year || '2024'}
              </p>
              {applicant?.portfolio_url && (
                <a
                  href={applicant.portfolio_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300 mt-2"
                >
                  <ExternalLink className="w-3 h-3" />
                  Portfolio / GitHub: {applicant.portfolio_url}
                </a>
              )}
            </div>
          </div>

          {/* Unlocked Contact Details (Visible When Accepted) */}
          {isAccepted ? (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
              <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs">
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                <span>Contact Details Unlocked! Candidate is on your team.</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-950/40 transition-all hover:scale-102"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Chat on WhatsApp ({applicant?.whatsapp_number})
                  </a>
                ) : (
                  <span className="text-xs text-slate-300">
                    Email: <strong className="text-white">{applicant?.college_email || 'Verified Student'}</strong>
                  </span>
                )}
                {applicant?.telegram_handle && (
                  <span className="px-2.5 py-1 rounded-lg bg-sky-500/20 text-sky-300 border border-sky-500/30 text-xs font-semibold">
                    Telegram: {applicant.telegram_handle}
                  </span>
                )}
              </div>
            </div>
          ) : null}

          {/* Skill Compatibility Indicator */}
          <div className="p-4 rounded-2xl bg-[#0c1427] border border-[#1e2d4a] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                Compatibility Match Score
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
              Applicant Pitch Note:
            </div>
            <div className="p-4 rounded-2xl bg-[#0c1427] border border-[#1e2d4a] text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
              {application.message}
            </div>
            <span className="text-[11px] text-slate-500 flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              Submitted {new Date(application.created_at).toLocaleDateString()}
            </span>
          </div>

          {/* Decision Actions */}
          <div className="pt-3 border-t border-[#1e2d4a] flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-slate-400 hover:text-white hover:bg-[#1e293b] rounded-xl transition-colors"
            >
              Close
            </button>
            <button
              type="button"
              disabled={isUpdating || currentStatus === 'Shortlisted'}
              onClick={() => handleUpdateStatus('Shortlisted')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500/10 text-sky-300 border border-sky-500/30 hover:bg-sky-500/20 text-xs font-bold transition-all disabled:opacity-50 cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5" />
              {currentStatus === 'Shortlisted' ? 'Shortlisted' : 'Shortlist'}
            </button>
            <button
              type="button"
              disabled={isUpdating || currentStatus === 'Declined'}
              onClick={() => handleUpdateStatus('Declined')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 hover:text-rose-300 text-slate-300 text-xs font-bold border border-slate-700 hover:border-rose-500/30 transition-all disabled:opacity-50 cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              {currentStatus === 'Declined' ? 'Declined' : 'Decline'}
            </button>
            <button
              type="button"
              disabled={isUpdating || currentStatus === 'Accepted'}
              onClick={() => handleUpdateStatus('Accepted')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-950/40 transition-all disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              {currentStatus === 'Accepted' ? 'Accepted' : 'Accept Candidate'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
