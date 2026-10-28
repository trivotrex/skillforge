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
  Building2,
  Bookmark,
  Phone,
  Send,
} from 'lucide-react';

interface ApplicantReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: ApplicationWithDetails | null;
  onStatusUpdated: () => void;
}

export function ApplicantReviewModal({
  isOpen,
  onClose,
  application,
  onStatusUpdated,
}: ApplicantReviewModalProps) {
  const [isUpdating, setIsUpdating] = useState(false);

  if (!isOpen || !application) return null;

  const applicant = application.applicant;
  const role = application.role;
  const project = application.project;

  const handleUpdateStatus = async (status: ApplicationStatus) => {
    try {
      setIsUpdating(true);
      await dataService.updateApplicationStatus(application.id, status);
      onStatusUpdated();
    } catch (err: unknown) {
      alert(`Error updating status: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setIsUpdating(false);
    }
  };

  const isAccepted = application.status === 'Accepted';
  const whatsappUrl = applicant?.whatsapp_number
    ? getWhatsAppChatUrl(
        applicant.whatsapp_number,
        `Hi ${applicant.full_name}! We reviewed your application for "${role?.role_title}" in "${project?.title}" on SkillForge, and we are excited to have you on board!`
      )
    : '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-indigo-50/60 to-white border-b border-slate-100 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-full border border-indigo-200">
                Candidate Review
              </span>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  application.status === 'Accepted'
                    ? 'bg-emerald-100 text-emerald-800'
                    : application.status === 'Shortlisted'
                    ? 'bg-sky-100 text-sky-800'
                    : application.status === 'Declined'
                    ? 'bg-slate-200 text-slate-700'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {application.status}
              </span>
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 mt-1">
              {role?.role_title || 'Role Candidate'}
            </h3>
            <p className="text-xs text-slate-600 truncate">{project?.title}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 overflow-y-auto max-h-[75vh]">
          {/* Candidate Profile Header */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white font-black flex items-center justify-center text-lg shrink-0 shadow-md shadow-indigo-100">
              {applicant?.full_name?.charAt(0) || <User className="w-6 h-6" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <h4 className="font-extrabold text-slate-900 text-base truncate">
                  {applicant?.full_name || 'Anonymous Student'}
                </h4>
                {applicant?.university && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                    {applicant.university.short_name}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 flex items-center gap-1.5 mt-0.5">
                <GraduationCap className="w-3.5 h-3.5 text-slate-600" />
                {applicant?.major || 'Undeclared'} • Class of {applicant?.cohort_year || '2024'}
              </p>
              {applicant?.portfolio_url && (
                <a
                  href={applicant.portfolio_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 mt-2"
                >
                  <ExternalLink className="w-3 h-3" />
                  Portfolio / GitHub: {applicant.portfolio_url}
                </a>
              )}
            </div>
          </div>

          {/* Unlocked Contact Details (Visible When Accepted) */}
          {isAccepted ? (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3">
              <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span>Contact Details Unlocked! Candidate is on your team.</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-200 transition-all hover:scale-102"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Chat on WhatsApp ({applicant?.whatsapp_number})
                  </a>
                ) : (
                  <span className="text-xs text-slate-600">
                    Email: <strong className="text-slate-800">{applicant?.college_email || 'Verified Student'}</strong>
                  </span>
                )}
                {applicant?.telegram_handle && (
                  <span className="px-2.5 py-1 rounded-lg bg-sky-100 text-sky-800 text-xs font-semibold">
                    Telegram: {applicant.telegram_handle}
                  </span>
                )}
              </div>
            </div>
          ) : null}

          {/* Skill Compatibility Indicator */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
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
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <MessageSquare className="w-3.5 h-3.5 text-slate-600" />
              Applicant Pitch Note:
            </div>
            <div className="p-4 rounded-2xl bg-slate-100/70 border border-slate-200 text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
              {application.message}
            </div>
            <span className="text-[11px] text-slate-600 flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              Submitted {new Date(application.created_at).toLocaleDateString()}
            </span>
          </div>

          {/* Decision Actions */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Close
            </button>
            <button
              type="button"
              disabled={isUpdating || application.status === 'Shortlisted'}
              onClick={() => handleUpdateStatus('Shortlisted')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 text-xs font-bold transition-all disabled:opacity-50"
            >
              <Bookmark className="w-3.5 h-3.5" />
              Shortlist
            </button>
            <button
              type="button"
              disabled={isUpdating || application.status === 'Declined'}
              onClick={() => handleUpdateStatus('Declined')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-700 text-xs font-bold border border-slate-200 transition-all disabled:opacity-50"
            >
              <XCircle className="w-3.5 h-3.5" />
              Decline
            </button>
            <button
              type="button"
              disabled={isUpdating || application.status === 'Accepted'}
              onClick={() => handleUpdateStatus('Accepted')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-200 transition-all disabled:opacity-50"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              Accept Candidate
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
