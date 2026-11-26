'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { RoleNeeded, Project } from '@/types/database';
import { useAuth } from '@/context/AuthContext';
import { dataService } from '@/lib/supabaseClient';
import { SmartMatchBadge } from './SmartMatchBadge';
import { useToast } from '@/components/ui/ToastProvider';
import { useSubscription } from '@/hooks/useSubscription';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { isActionRestricted } from '@/lib/moderation';
import {
  X,
  Send,
  AlertCircle,
  CheckCircle2,
  SlidersHorizontal,
  User,
  GraduationCap,
  Loader2,
  Lock,
  Zap,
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
  const { user, profile, isAdmin, needsOnboarding } = useAuth();
  const { notify } = useToast();
  const { tier, isPlusOrHigher, isPro, usageLimits, openUpgradeModal } = useSubscription();
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [activeApplicationCount, setActiveApplicationCount] = useState(0);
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

  // Free-plan usage meter: count active (Pending + Shortlisted) applications.
  useEffect(() => {
    if (!isOpen || !user) return;
    let active = true;
    dataService
      .getUserApplications(user.id)
      .then((apps) => {
        if (!active) return;
        setActiveApplicationCount(
          apps.filter((app) => app.status === 'Pending' || app.status === 'Shortlisted').length
        );
      })
      .catch(() => {
        // Leave the guard optimistic if the count cannot be loaded.
      });
    return () => {
      active = false;
    };
  }, [isOpen, user]);

  if (!isOpen || !role || !project) return null;

  const isAvailable = project.status === 'Open' && role.status === 'Open';
  const previewMatch = calculateSkillMatch(profile?.skill_tags || [], role.required_skills);
  const pitchTip =
    previewMatch.matchedSkills.length > 0
      ? `Lead with ${previewMatch.matchedSkills.slice(0, 3).join(', ')}${
          previewMatch.missingSkills.length > 0
            ? ` and name one gap you're actively learning (${previewMatch.missingSkills[0]}).`
            : '.'
        }`
      : 'Name the skills you are closest to and one concrete project where you used them.';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError('Please sign in first to submit an application.');
      return;
    }
    if (!isAdmin) {
      const check = isActionRestricted(profile, 'apply_role');
      if (check.restricted) {
        const msg = check.message || 'Applying to roles is currently restricted on your account.';
        setError(msg);
        notify({ title: 'Action restricted', description: msg, tone: 'error' });
        return;
      }
    }
    if (!isAvailable) {
      setError('Cannot apply: This project or role is closed and no longer accepting applications.');
      return;
    }
    if (!isPlusOrHigher) {
      let liveCount = activeApplicationCount;
      try {
        const apps = await dataService.getUserApplications(user.id);
        liveCount = apps.filter(
          (app) => app.status === 'Pending' || app.status === 'Shortlisted'
        ).length;
        setActiveApplicationCount(liveCount);
      } catch {
        // Fall back to the loaded count if the refresh fails.
      }
      if (liveCount >= usageLimits.activeApplications) {
        openUpgradeModal({
          feature: 'Unlimited role applications',
          title: 'Unlock unlimited applications with Plus',
          description: `Campus Explorer allows ${usageLimits.activeApplications} active applications at a time. Plus is Rp 15.000/bulan and removes the cap across every campus.`,
          recommendedTier: 'plus',
        });
        return;
      }
    }
    if (!message.trim()) {
      setError('Please write a brief pitch or introduction message.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await dataService.submitApplication(role.id, user.id, message.trim(), tier);
      setActiveApplicationCount((count) => count + 1);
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
      className="fixed inset-0 z-50 m-auto w-[calc(100%-2rem)] max-w-lg max-h-[calc(100dvh-1rem)] overflow-hidden p-0 bg-transparent text-sf-foreground backdrop:bg-black/75 backdrop:backdrop-blur-sm"
    >
      <div className="sf-surface flex max-h-[calc(100dvh-1rem)] w-full flex-col overflow-hidden rounded-3xl text-sf-foreground shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-sf-border bg-sf-inset px-6 py-4">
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
        <div
          data-lenis-prevent
          className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-6"
        >
          {isSubmitted ? (
            <div className="py-8 flex flex-col items-center justify-center text-center space-y-3">
              <div className="sf-check-pop w-12 h-12 rounded-2xl bg-[var(--sf-emerald)]/15 text-[var(--sf-emerald-soft)] border border-[var(--sf-emerald)]/35 flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h4 ref={successHeadingRef} tabIndex={-1} className="text-lg font-medium text-[var(--text-primary)] focus:outline-none" role="status" aria-live="polite">Application submitted</h4>
              <p className="text-sm text-[var(--text-secondary)] max-w-sm">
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
                    <span>Your profile is missing major or skills. Complete it before applying.</span>
                  </div>
                  <Link
                    href="/onboarding"
                    onClick={closeDialog}
                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black font-semibold rounded-xl text-center text-xs shrink-0"
                  >
                    Complete Profile &rarr;
                  </Link>
                </div>
              )}

              {/* Skill Match Breakdown Box */}
              <div className="p-4 rounded-2xl bg-sf-inset border border-sf-border space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-sf-accent" />
                    Skill Compatibility Check
                  </span>
                  <SmartMatchBadge
                    userSkills={profile?.skill_tags || []}
                    requiredSkills={role.required_skills}
                    compact
                  />
                </div>
                {isPlusOrHigher ? (
                  <SmartMatchBadge
                    userSkills={profile?.skill_tags || []}
                    requiredSkills={role.required_skills}
                    showBreakdown
                  />
                ) : (
                  <div className="rounded-xl border border-dashed border-sf-border bg-sf-surface p-3">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold text-sf-foreground">
                      <Lock className="h-3.5 w-3.5 text-sf-quiet" aria-hidden="true" />
                      Detailed skill-gap breakdown is a Plus feature
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-sf-muted">
                      See every matched skill, the gaps worth learning, and pitch tips for this role.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        openUpgradeModal({
                          feature: 'Skill-gap & role-fit breakdown',
                          title: 'Unlock the full skill-gap story with Plus',
                          description:
                            'Plus is Rp 15.000/bulan and shows matched skills, missing skills to learn, pitch tips, and all future applications.',
                          recommendedTier: 'plus',
                        })
                      }
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-sf-action/35 bg-sf-action/10 px-2.5 py-1.5 text-[11px] font-semibold text-sf-foreground transition-colors"
                    >
                      <SlidersHorizontal className="h-3 w-3 text-sf-action" aria-hidden="true" />
                      See full breakdown · Plus Rp 15.000
                    </button>
                  </div>
                )}
                {isPlusOrHigher && (
                  <p className="rounded-lg border border-sf-emerald/25 bg-sf-emerald/[0.06] px-2.5 py-2 text-[10.5px] leading-relaxed text-sf-muted">
                    <strong className="font-bold text-sf-emerald-soft">Pitch tip:</strong> {pitchTip}
                  </p>
                )}
              </div>

              {!isPlusOrHigher && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sf-border bg-sf-raised/60 px-3 py-2 text-[11px]">
                  <span className="font-medium text-sf-muted">
                    Free plan · <strong className="text-sf-foreground">{activeApplicationCount}/{usageLimits.activeApplications}</strong> active applications
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      openUpgradeModal({
                        feature: 'Unlimited role applications',
                        title: 'Apply everywhere with Plus',
                        description:
                          'Plus removes the 2-application cap, unlocks cross-campus applications, and includes the full skill breakdown for Rp 15.000/bulan.',
                        recommendedTier: 'plus',
                      })
                    }
                    className="font-bold text-sf-action hover:underline"
                  >
                    Unlock unlimited
                  </button>
                </div>
              )}

              {!isPro && (
                <button
                  type="button"
                  onClick={() =>
                    openUpgradeModal({
                      feature: 'Recommended Pro application',
                      title: 'Get pinned to the top of the inbox',
                      description:
                        'Pro members (Rp 25.000/bulan) have their applications tagged Recommended and pinned above standard applicants for the project lead.',
                      recommendedTier: 'pro',
                    })
                  }
                  className="flex w-full items-start gap-2 rounded-xl border border-sf-gold/35 bg-sf-gold/[0.07] px-3 py-2 text-left text-[11px] leading-relaxed text-sf-muted transition-transform active:scale-[0.99]"
                >
                  <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sf-gold" aria-hidden="true" />
                  <span>
                    <strong className="font-bold text-sf-foreground"> Pro members (Rp 25.000/bulan)</strong> have their
                    application pinned as &lsquo;Recommended&rsquo; at the top of the project lead&apos;s inbox.
                  </span>
                </button>
              )}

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
                  className="w-full text-sm p-3 rounded-xl border border-sf-border bg-sf-inset text-white font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/40 resize-none transition-colors"
                  required
                />
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>Be specific about your skills and availability.</span>
                  <span>{message.length} chars</span>
                </div>
              </div>

              {error && (
                <div role="alert" className="sf-shake p-3 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-200 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{error}</span>
                </div>
              )}

              {/* Modal Actions */}
              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeDialog}
                  className="sf-btn-secondary h-9 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || needsOnboarding || !isAvailable}
                  className="sf-btn-primary h-9 text-xs"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Submitting application...
                    </>
                  ) : !isAvailable ? (
                    'Position Closed'
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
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
