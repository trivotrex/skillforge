'use client';

import React from 'react';
import { useTheme } from '@/components/theme/ThemeProvider';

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
  showDot = true,
}: StatusBadgeProps) {
  const normalized = normalizeStatus(status);
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  // Semantic campus palette with accessible ink-on-paper contrast.
  let styleClasses = isDark
    ? 'bg-slate-800/90 text-slate-300 border-slate-700/80'
    : 'bg-stone-100 text-stone-700 border-stone-300';
  let dotColor = 'bg-stone-500';

  if (normalized === 'Open') {
    styleClasses = isDark
      ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60'
      : 'bg-emerald-50 text-emerald-800 border-emerald-300';
    dotColor = isDark ? 'bg-emerald-400' : 'bg-emerald-600';
  } else if (normalized === 'Accepted') {
    styleClasses = isDark
      ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/70'
      : 'bg-emerald-50 text-emerald-800 border-emerald-300';
    dotColor = isDark ? 'bg-emerald-400' : 'bg-emerald-600';
  } else if (normalized === 'Shortlisted') {
    styleClasses = isDark
      ? 'bg-sky-950/80 text-sky-300 border-sky-700/60'
      : 'bg-blue-50 text-blue-800 border-blue-300';
    dotColor = isDark ? 'bg-sky-400' : 'bg-blue-600';
  } else if (normalized === 'Interviewing') {
    styleClasses = isDark
      ? 'bg-indigo-950/80 text-indigo-300 border-indigo-700/60'
      : 'bg-indigo-50 text-indigo-800 border-indigo-300';
    dotColor = isDark ? 'bg-indigo-400' : 'bg-indigo-600';
  } else if (normalized === 'Pending') {
    styleClasses = isDark
      ? 'bg-amber-950/70 text-amber-300 border-amber-700/60'
      : 'bg-amber-50 text-amber-800 border-amber-300';
    dotColor = isDark ? 'bg-amber-400' : 'bg-amber-600';
  } else if (normalized === 'Filled' || normalized === 'Closed') {
    styleClasses = isDark
      ? 'bg-slate-800/90 text-slate-400 border-slate-700/80'
      : 'bg-stone-100 text-stone-600 border-stone-300';
    dotColor = isDark ? 'bg-slate-500' : 'bg-stone-500';
  } else if (normalized === 'Declined') {
    styleClasses = isDark
      ? 'bg-rose-950/60 text-rose-300 border-rose-800/60'
      : 'bg-rose-50 text-rose-800 border-rose-300';
    dotColor = isDark ? 'bg-rose-400' : 'bg-rose-600';
  } else if (normalized === 'Withdrawn') {
    styleClasses = isDark
      ? 'bg-slate-900/70 text-slate-400 border-slate-700/70 border-dashed'
      : 'bg-stone-100 text-stone-600 border-stone-300 border-dashed';
    dotColor = isDark ? 'bg-slate-500' : 'bg-stone-500';
  }

  const sizeClasses =
    size === 'sm'
      ? 'px-2.5 py-0.5 text-[11px] gap-1.5'
      : size === 'lg'
      ? 'px-3.5 py-1.5 text-xs font-bold gap-2'
      : 'px-3 py-1 text-xs gap-1.5';

  return (
    <span
      className={`inline-flex items-center font-bold tracking-tight rounded-full border transition-colors select-none ${sizeClasses} ${styleClasses} ${className}`}
    >
      {showDot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`} />}
      <span>{normalized}</span>
    </span>
  );
}
