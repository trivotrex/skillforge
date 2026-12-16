'use client';

import React, { useState } from 'react';
import { AlertTriangle, Ban, LogOut, ShieldAlert, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { getLocaleTag } from '@/lib/i18n';
import {
  getEffectiveModerationState,
  RESTRICTED_ACTION_OPTIONS,
} from '@/lib/moderation';

const RESTRICTED_ACTION_LABELS_ID: Record<string, string> = {
  create_project: 'Buat proyek baru',
  apply_role: 'Lamar ke peran',
  send_message: 'Kirim pesan chat',
  edit_profile: 'Edit profil publik',
};

/**
 * Displays active moderation notices (warnings, restrictions) and enforces
 * full-screen blocks for suspended or banned accounts. Never blocks admins.
 */
export function ModerationGuardBanner() {
  const { user, profile, isAdmin, signOut } = useAuth();
  const { language, isId } = useLanguage();
  const [dismissedWarning, setDismissedWarning] = useState(false);

  if (!user || !profile || isAdmin) return null;

  const state = getEffectiveModerationState(profile);
  if (state.status === 'active') return null;

  const localeTag = getLocaleTag(language);

  if (state.isBlockedFromSite) {
    const isBanned = state.status === 'banned';
    const untilLabel = state.until
      ? new Date(state.until).toLocaleString(localeTag, {
          dateStyle: 'medium',
          timeStyle: 'short',
        })
      : null;

    return (
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="moderation-block-title"
        className="fixed inset-0 z-[260] flex items-center justify-center bg-[var(--bg-canvas)]/95 p-4 backdrop-blur-md"
      >
        <div className="w-full max-w-md rounded-2xl border border-rose-500/35 bg-[var(--bg-surface)] p-6 text-center shadow-2xl space-y-4">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-rose-500/35 bg-rose-500/12 text-[var(--sf-maroon)]">
            <Ban className="h-5 w-5" aria-hidden="true" />
          </span>

          <div className="space-y-1.5">
            <h1
              id="moderation-block-title"
              className="text-xl font-medium text-[var(--text-primary)]"
            >
              {isBanned
                ? isId
                  ? 'Akun diblokir permanen'
                  : 'Account permanently banned'
                : isId
                  ? 'Akun ditangguhkan sementara'
                  : 'Account temporarily suspended'}
            </h1>
            {!isBanned && untilLabel && (
              <p className="text-xs font-medium text-[var(--sf-gold)]">
                {isId ? `Penangguhan berakhir pada ${untilLabel}` : `Suspension lifts on ${untilLabel}`}
              </p>
            )}
          </div>

          {state.reason && (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 text-left text-xs leading-relaxed text-[var(--text-secondary)]">
              <p className="font-semibold text-[var(--text-primary)]">{isId ? 'Alasan' : 'Reason'}</p>
              <p className="mt-1">{state.reason}</p>
            </div>
          )}

          <p className="text-xs leading-relaxed text-[var(--text-muted)]">
            {isId
              ? 'Jika kamu yakin keputusan ini keliru, hubungi moderasi platform di '
              : 'If you believe this decision was made in error, contact platform moderation at '}
            <a
              href="mailto:na.bonafena@gmail.com?subject=Moderation%20Appeal"
              className="font-semibold text-[var(--sf-action)] underline"
            >
              na.bonafena@gmail.com
            </a>
            .
          </p>

          <button
            type="button"
            onClick={() => void signOut()}
            className="sf-btn-secondary h-10 w-full text-xs cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            {isId ? 'Keluar' : 'Sign out'}
          </button>
        </div>
      </div>
    );
  }

  if (state.status === 'restricted') {
    const scopeLabels = state.restrictedActions
      .map((code) =>
        isId
          ? RESTRICTED_ACTION_LABELS_ID[code] ??
            RESTRICTED_ACTION_OPTIONS.find((opt) => opt.value === code)?.label ??
            code
          : RESTRICTED_ACTION_OPTIONS.find((opt) => opt.value === code)?.label ?? code
      )
      .join(', ');
    const untilLabel = state.until
      ? isId
        ? ` hingga ${new Date(state.until).toLocaleDateString(localeTag)}`
        : ` until ${new Date(state.until).toLocaleDateString(localeTag)}`
      : '';

    return (
      <div
        role="status"
        className="border-b border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-[var(--sf-maroon)]"
      >
        <div className="container mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-2 text-center">
          <ShieldAlert className="h-4 w-4 shrink-0 text-[var(--sf-maroon)]" aria-hidden="true" />
          <span>
            <strong className="font-semibold text-[var(--text-primary)]">
              {isId ? `Akun dibatasi${untilLabel}:` : `Account restricted${untilLabel}:`}
            </strong>{' '}
            {scopeLabels || (isId ? 'Tindakan tertentu dinonaktifkan' : 'Certain actions are disabled')}.
            {state.reason ? (isId ? ` Alasan: ${state.reason}` : ` Reason: ${state.reason}`) : ''}
          </span>
        </div>
      </div>
    );
  }

  if (state.status === 'warned' && !dismissedWarning) {
    return (
      <div
        role="status"
        className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-[var(--sf-gold)]"
      >
        <div className="container mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <strong className="font-semibold text-[var(--text-primary)]">
                {isId
                  ? `Peringatan resmi${state.warningCount > 1 ? ` (#${state.warningCount})` : ''}:`
                  : `Formal warning${state.warningCount > 1 ? ` (#${state.warningCount})` : ''}:`}
              </strong>{' '}
              {state.reason ||
                (isId
                  ? 'Harap patuhi standar komunitas SkillForge dan hukum Indonesia yang berlaku.'
                  : 'Please follow SkillForge community standards and Indonesian law.')}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setDismissedWarning(true)}
            aria-label={isId ? 'Tutup pemberitahuan peringatan' : 'Dismiss warning notice'}
            className="rounded-md p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return null;
}
