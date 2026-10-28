'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { RoleNeeded, Project } from '@/types/database';
import { useAuth } from '@/context/AuthContext';
import { dataService } from '@/lib/supabaseClient';
import { SmartMatchBadge } from './SmartMatchBadge';
import {
  X,
  Send,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  User,
  GraduationCap,
} from 'lucide-react';

interface RoleApplyModalProps {
  isOpen: boolean;
  onClose: () => void;
  role: RoleNeeded | null;
  project: Project | null;
  onSuccess: () => void;
}

export function RoleApplyModal({
  isOpen,
  onClose,
  role,
  project,
  onSuccess,
}: RoleApplyModalProps) {
  const { user, profile, needsOnboarding } = useAuth();
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!isOpen || !role || !project) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError('Please sign in first to submit an application.');
      return;
    }
    if (!message.trim()) {
      setError('Please write a brief pitch or introduction message.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await dataService.submitApplication(role.id, user.id, message.trim());
      setIsSubmitted(true);
      setTimeout(() => {
        onSuccess();
        onClose();
        setIsSubmitted(false);
        setMessage('');
      }, 1500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to submit application. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-[#0f172a] rounded-3xl max-w-lg w-full border border-[#1e2d4a] shadow-2xl overflow-hidden flex flex-col text-slate-100">
        {/* Header */}
        <div className="px-6 py-4 bg-[#0c1427] border-b border-[#1e2d4a] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300 bg-blue-950 px-2 py-0.5 rounded-full border border-blue-800">
              Role Application
            </span>
            <h3 className="text-lg font-bold text-white mt-1">
              Apply for {role.role_title}
            </h3>
            <p className="text-xs text-slate-400 truncate">{project.title}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-[#16223e] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 overflow-y-auto max-h-[75vh]">
          {isSubmitted ? (
            <div className="py-8 flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-950 text-emerald-400 border border-emerald-800/60 flex items-center justify-center shadow-lg shadow-emerald-950/40">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h4 className="text-lg font-bold text-white">Application Submitted!</h4>
              <p className="text-sm text-slate-400 max-w-sm">
                Your pitch note and skill profile have been sent to the project committee. You can track progress in your Dashboard.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {needsOnboarding && (
                <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-800/60 text-amber-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
                    <span>Your profile is missing major/skills. Complete it to unlock applying!</span>
                  </div>
                  <Link
                    href="/onboarding"
                    onClick={onClose}
                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black font-extrabold rounded-xl text-center text-xs shrink-0"
                  >
                    Complete Profile &rarr;
                  </Link>
                </div>
              )}

              {/* Skill Match Breakdown Box */}
              <div className="p-4 rounded-2xl bg-[#0c1427] border border-[#1e2d4a] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                    Skill Compatibility Check
                  </span>
                  <SmartMatchBadge
                    userSkills={profile?.skill_tags || []}
                    requiredSkills={role.required_skills}
                    compact
                  />
                </div>
                <SmartMatchBadge
                  userSkills={profile?.skill_tags || []}
                  requiredSkills={role.required_skills}
                  showBreakdown
                />
              </div>

              {/* Applicant Profile Summary */}
              <div className="p-3 rounded-2xl bg-blue-950/40 border border-blue-900/50 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white font-bold flex items-center justify-center shrink-0 text-sm shadow-xs">
                  {profile?.full_name?.charAt(0) || <User className="w-4 h-4" />}
                </div>
                <div className="text-xs leading-tight">
                  <span className="font-semibold text-white block">
                    {profile?.full_name || 'Anonymous Student'}
                  </span>
                  <span className="text-slate-400 flex items-center gap-1 mt-0.5">
                    <GraduationCap className="w-3.5 h-3.5 text-sky-400" />
                    {profile?.major || 'Undecided Major'} • Cohort {profile?.cohort_year || '2024'}
                  </span>
                </div>
              </div>

              {/* Pitch Note / Message Textarea */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Pitch Note & Introduction <span className="text-rose-400">*</span>
                </label>
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Introduce yourself, your relevant coursework or projects, and why you are excited to contribute to this team..."
                  className="w-full text-sm p-3 rounded-xl border border-[#1e2d4a] bg-[#0c1427] text-white font-medium placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none transition-all"
                  required
                />
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>Be specific about your skills and availability.</span>
                  <span>{message.length} chars</span>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-200 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{error}</span>
                </div>
              )}

              {/* Modal Actions */}
              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || needsOnboarding}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-600/30 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? (
                    'Submitting...'
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      Submit Application
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
