'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ModalPortal } from '@/components/ui/ModalPortal';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/ToastProvider';
import type { Profile, Project, RoleNeeded } from '@/types/database';

interface VouchModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project | null;
  role?: RoleNeeded | null;
  teammate: Profile | null;
  onVouched?: () => void;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Needs work',
  2: 'Inconsistent',
  3: 'Dependable',
  4: 'Strong contributor',
  5: 'Exceptional teammate',
};

export function VouchModal({
  isOpen,
  onClose,
  project,
  role,
  teammate,
  onVouched,
}: VouchModalProps) {
  const { user } = useAuth();
  const { notify } = useToast();
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const candidateSkills = Array.from(
    new Set([
      ...(role?.required_skills ?? []),
      ...(teammate?.skill_tags ?? []),
    ])
  ).slice(0, 10);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedSkills((role?.required_skills ?? teammate?.skill_tags ?? []).slice(0, 3));
    setRating(5);
    setComment('');
    setError(null);
    setIsSubmitted(false);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    dialogRef.current?.focus();
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, role, teammate]);

  if (!isOpen || !project || !teammate) return null;

  const toggleSkill = (skill: string) => {
    setSelectedSkills((current) =>
      current.includes(skill)
        ? current.filter((item) => item !== skill)
        : [...current, skill].slice(0, 6)
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) {
      setError('Sign in to submit a peer vouch.');
      return;
    }
    if (selectedSkills.length === 0) {
      setError('Select at least one skill you observed in this project.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await dataService.submitVouch({
        projectId: project.id,
        roleId: role?.id ?? null,
        voucherId: user.id,
        voucheeId: teammate.id,
        vouchedSkills: selectedSkills,
        reliabilityRating: rating,
        comment: comment.trim() || undefined,
      });
      setIsSubmitted(true);
      notify({
        title: 'Peer vouch saved',
        description: `${teammate.full_name}'s Trust Score has been updated.`,
        tone: 'success',
      });
      onVouched?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save vouch.';
      setError(msg);
      notify({ title: 'Could not save vouch', description: msg, tone: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalPortal>
    <div
      className="fixed inset-0 z-[130] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-sm animate-fadeIn sm:p-6"
      data-lenis-prevent
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="vouch-modal-title"
        className="my-auto w-full max-w-lg rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl animate-scaleUp focus:outline-none"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="vouch-modal-title"
              className="text-balance text-lg font-bold tracking-tight text-[var(--text-primary)]"
            >
              Vouch for {teammate.full_name}
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {project.title}
              {role ? ` · ${role.role_title}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close vouch dialog"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-1.5 text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {isSubmitted ? (
          <div className="mt-6 flex flex-col items-center rounded-2xl border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/10 px-5 py-8 text-center">
            <span className="sf-check-pop flex h-12 w-12 items-center justify-center rounded-full border border-[var(--sf-emerald)]/40 bg-[var(--sf-emerald)]/15 text-[var(--sf-emerald-soft)]">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </span>
            <h3 className="mt-3 text-base font-bold text-[var(--text-primary)]">
              Vouch recorded
            </h3>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--text-secondary)]">
              Your endorsement is now reflected on {teammate.full_name}&apos;s profile and Trust Score.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="sf-btn-primary mt-5 h-9 rounded-lg px-5 text-xs"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Skills demonstrated on this project
                </span>
                <span className="text-xs tabular-nums text-[var(--text-muted)]">
                  {selectedSkills.length}/6
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {candidateSkills.map((skill) => {
                  const active = selectedSkills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleSkill(skill)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors active:scale-[0.98] ${
                        active
                          ? 'border-[var(--sf-action)]/45 bg-[var(--sf-action)]/12 text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />}
                      {skill}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Reliability &amp; follow-through
                </span>
                <span className="text-xs font-medium text-[var(--sf-emerald-soft)]">
                  {RATING_LABELS[rating]}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={rating === value}
                    onClick={() => setRating(value)}
                    className={`h-9 rounded-lg border text-xs font-bold tabular-nums transition-colors active:scale-[0.98] ${
                      rating === value
                        ? 'border-[var(--sf-action)] bg-[var(--sf-action)] text-white'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="vouch-comment"
                className="block text-xs font-semibold text-[var(--text-primary)]"
              >
                Short note (optional)
              </label>
              <textarea
                id="vouch-comment"
                rows={3}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="What did they ship or own well during the project?"
                className="mt-1.5 w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="sf-shake flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="sf-btn-secondary h-9 rounded-lg text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="sf-btn-primary h-9 rounded-lg text-xs"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Saving vouch...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Submit Vouch
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
    </ModalPortal>
  );
}
