'use client';

import React from 'react';
import { useTheme } from '@/components/theme/ThemeProvider';
import { useLanguage } from '@/context/LanguageContext';
import { translateStatus } from '@/lib/i18n';

export type AnyStatus =
  | 'Open'
  | 'Closed'
  | 'Filled'
  | 'Pending'
  | 'Shortlisted'
  | 'Interviewing'
  | 'Accepted'
  | 'Declined'
  | 'Rejected'
  | string;

interface StatusBadgeProps {
  status: AnyStatus;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showDot?: boolean;
}

export function normalizeStatus(raw: string): string {
  if (!raw) return 'Unknown';
  const lower = raw.trim().toLowerCase();
  switch (lower) {
    case 'open':
      return 'Open';
    case 'closed':
      return 'Closed';
    case 'filled':
      return 'Filled';
    case 'pending':
      return 'Pending';
    case 'shortlisted':
      return 'Shortlisted';
    case 'interviewing':
      return 'Interviewing';
    case 'accepted':
      return 'Accepted';
    case 'declined':
    case 'rejected':
      return 'Declined';
    case 'withdrawn':
      return 'Withdrawn';
    default:
      return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
  }
}

export function StatusBadge({
  status,
  size = 'sm',
  className = '',
  showDot = false,
}: StatusBadgeProps) {
  void showDot;
  const normalized = normalizeStatus(status);
  const { theme } = useTheme();
  const { language } = useLanguage();
  const isDark = theme === 'dark';

  // Semantic campus palette with accessible ink-on-paper contrast.
  let styleClasses = isDark
    ? 'bg-[var(--sf-raised)]/90 text-[var(--sf-text-muted)] border-slate-700/80'
    : 'bg-stone-100 text-stone-700 border-stone-300';

  if (normalized === 'Open') {
    styleClasses = isDark
      ? 'bg-emerald-950/70 text-[var(--sf-emerald-soft)] border-emerald-800/60'
      : 'bg-emerald-50 text-emerald-800 border-emerald-300';
  } else if (normalized === 'Accepted') {
    styleClasses = isDark
      ? 'bg-emerald-950/80 text-[var(--sf-emerald-soft)] border-emerald-700/70'
      : 'bg-emerald-50 text-emerald-800 border-emerald-300';
  } else if (normalized === 'Shortlisted') {
    styleClasses = isDark
      ? 'bg-[var(--sf-cyan)]/12/80 text-[var(--sf-accent-soft)] border-sky-700/60'
      : 'bg-blue-50 text-blue-800 border-blue-300';
  } else if (normalized === 'Interviewing') {
    styleClasses = isDark
      ? 'bg-[var(--sf-lavender)]/12/80 text-[var(--sf-lavender)] border-indigo-700/60'
      : 'bg-indigo-50 text-indigo-800 border-indigo-300';
  } else if (normalized === 'Pending') {
    styleClasses = isDark
      ? 'bg-amber-950/70 text-[var(--sf-amber)] border-amber-700/60'
      : 'bg-amber-50 text-amber-800 border-amber-300';
  } else if (normalized === 'Filled' || normalized === 'Closed') {
    styleClasses = isDark
      ? 'bg-[var(--sf-raised)]/90 text-[var(--sf-text-subtle)] border-slate-700/80'
      : 'bg-stone-100 text-stone-600 border-stone-300';
  } else if (normalized === 'Declined') {
    styleClasses = isDark
      ? 'bg-rose-950/60 text-[var(--sf-maroon)] border-rose-800/60'
      : 'bg-rose-50 text-rose-800 border-rose-300';
  } else if (normalized === 'Withdrawn') {
    styleClasses = isDark
      ? 'bg-[var(--sf-surface)]/70 text-[var(--sf-text-subtle)] border-slate-700/70 border-dashed'
      : 'bg-stone-100 text-stone-600 border-stone-300 border-dashed';
  }

  const sizeClasses =
    size === 'sm'
      ? 'px-2 py-0.5 text-xs gap-1.5'
      : size === 'lg'
      ? 'px-3 py-1 text-xs font-semibold gap-2'
      : 'px-2.5 py-0.5 text-xs gap-1.5';

  return (
    <span
      className={`inline-flex items-center font-semibold rounded border transition-colors select-none ${sizeClasses} ${styleClasses} ${className}`}
    >
      <span>{translateStatus(normalized, language)}</span>
    </span>
  );
}
