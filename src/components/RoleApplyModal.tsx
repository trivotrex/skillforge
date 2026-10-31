'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { RoleNeeded, Project } from '@/types/database';
import { useAuth } from '@/context/AuthContext';
import { dataService } from '@/lib/supabaseClient';
import { SmartMatchBadge } from './SmartMatchBadge';
import { useToast } from '@/components/ui/ToastProvider';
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
  const { notify } = useToast();
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);
  const closeDialog = () => {
    setMessage('');
    setError(null);
    setIsSubmitted(false);
    if (dialogRef.current?.open) dialogRef.current.close();
    onClose();
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !role || !project || !dialog) return;

    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [isOpen, project, role]);

  useEffect(() => {
    if (isSubmitted) successHeadingRef.current?.focus();
  }, [isSubmitted]);

  if (!isOpen || !role || !project) return null;

  const isAvailable = project.status === 'Open' && role.status === 'Open';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError('Please sign in first to submit an application.');
      return;
    }
    if (!isAvailable) {
      setError('Cannot apply: This project or role is closed and no longer accepting applications.');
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
      notify({
        title: 'Application sent',
        description: `${role.role_title} · ${project.title}`,
        tone: 'success',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to submit application. Please try again.';
      setError(message);
      notify({ title: 'Could not send application', description: message, tone: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="role-application-title"
      onCancel={(event) => {
        event.preventDefault();
        closeDialog();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) closeDialog();
      }}
      className="fixed inset-0 z-50 m-auto w-[calc(100%-2rem)] max-w-lg max-h-[90dvh] p-0 bg-transparent text-slate-100 backdrop:bg-black/75 backdrop:backdrop-blur-sm"
    >
      <div className="sf-surface rounded-3xl w-full shadow-2xl overflow-hidden flex flex-col text-slate-100">
        {/* Header */}
        <div className="px-6 py-4 bg-sf-inset border-b border-sf-border flex items-center justify-between">
          <div>
            <h3 id="role-application-title" className="text-lg font-bold text-white">
              Apply for {role.role_title}
            </h3>
            <p className="text-xs text-slate-400 truncate">{project.title}</p>
          </div>
          <button
            type="button"
            onClick={closeDialog}
            aria-label="Close application dialog"
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-sf-raised transition-colors cursor-pointer"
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
              <h4 ref={successHeadingRef} tabIndex={-1} className="text-lg font-bold text-white focus:outline-none" role="status" aria-live="polite">Application Submitted!</h4>
              <p className="text-sm text-slate-400 max-w-sm">
                Your pitch note and skill profile have been sent to the project committee. You can track progress in your Dashboard.
              </p>
              <button
                type="button"
                onClick={() => {
                  setMessage('');
                  setError(null);
                  setIsSubmitted(false);
                  if (dialogRef.current?.open) dialogRef.current.close();
                  onSuccess();
                }}
                className="sf-button-primary mt-2 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold"
              >
                Done
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : !user ? (
            <div className="space-y-4 rounded-2xl border border-sf-border bg-sf-inset p-5 text-center">
              <p className="text-sm text-slate-300">Sign in to introduce yourself and apply for this role.</p>
              <Link href="/login" onClick={closeDialog} className="sf-button-primary inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-bold">
                Sign in to apply
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isAvailable && (
                <div role="alert" className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-800/60 text-rose-300 text-xs flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>
                    This position is no longer accepting applications because the project or role has been closed.
                  </span>
                </div>
              )}
              {needsOnboarding && (
                <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-800/60 text-amber-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
                    <span>Your profile is missing major/skills. Complete it to unlock applying!</span>
                  </div>
                  <Link
                    href="/onboarding"
                    onClick={closeDialog}
                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black font-extrabold rounded-xl text-center text-xs shrink-0"
                  >
                    Complete Profile &rarr;
                  </Link>
                </div>
              )}

              {/* Skill Match Breakdown Box */}
              <div className="p-4 rounded-2xl bg-sf-inset border border-sf-border space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-sf-accent" />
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
              <div className="p-3 rounded-2xl bg-sf-action-subtle/40 border border-blue-900/50 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sf-action text-white font-bold flex items-center justify-center shrink-0 text-sm shadow-xs">
                  {profile?.full_name?.charAt(0) || <User className="w-4 h-4" />}
                </div>
                <div className="text-xs leading-tight">
                  <span className="font-semibold text-white block">
                    {profile?.full_name || 'Anonymous Student'}
                  </span>
                  <span className="text-slate-400 flex items-center gap-1 mt-0.5">
                    <GraduationCap className="w-3.5 h-3.5 text-sf-accent" />
                    {profile?.major || 'Undecided Major'} • Cohort {profile?.cohort_year || '2024'}
                  </span>
                </div>
              </div>

              {/* Pitch Note / Message Textarea */}
              <div className="space-y-1.5">
                <label htmlFor="application-pitch" className="block text-xs font-semibold text-slate-300">
                  Pitch Note & Introduction <span className="text-rose-400">*</span>
                </label>
                <textarea
                  id="application-pitch"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  autoFocus
                  placeholder="Introduce yourself, your relevant coursework or projects, and why you are excited to contribute to this team..."
                  className="w-full text-sm p-3 rounded-xl border border-sf-border bg-sf-inset text-white font-medium placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none transition-all"
                  required
                />
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>Be specific about your skills and availability.</span>
                  <span>{message.length} chars</span>
                </div>
              </div>

              {error && (
                <div role="alert" className="p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-200 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{error}</span>
                </div>
              )}

              {/* Modal Actions */}
              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeDialog}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || needsOnboarding || !isAvailable}
                  className="sf-button-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-bold shadow-md shadow-blue-600/30 transition-all cursor-pointer"
                >
                  {isSubmitting ? (
                    'Submitting...'
                  ) : !isAvailable ? (
                    'Position Closed'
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
    </dialog>
  );
}
