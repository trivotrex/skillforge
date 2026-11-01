'use client';

import React from 'react';

export type AnyStatus =
  | 'Open'
  | 'Closed'
  | 'Filled'
  | 'Pending'
  | 'Shortlisted'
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

  // Semantic campus palette with accessible ink-on-paper contrast.
  let styleClasses = 'bg-stone-100 text-stone-700 border-stone-300';
  let dotColor = 'bg-stone-500';

  if (normalized === 'Open') {
    styleClasses = 'bg-emerald-50 text-emerald-800 border-emerald-300';
    dotColor = 'bg-emerald-600';
  } else if (normalized === 'Accepted') {
    styleClasses = 'bg-emerald-50 text-emerald-800 border-emerald-300';
    dotColor = 'bg-emerald-600';
  } else if (normalized === 'Shortlisted') {
    styleClasses = 'bg-blue-50 text-blue-800 border-blue-300';
    dotColor = 'bg-blue-600';
  } else if (normalized === 'Pending') {
    styleClasses = 'bg-amber-50 text-amber-800 border-amber-300';
    dotColor = 'bg-amber-600';
  } else if (normalized === 'Filled' || normalized === 'Closed') {
    styleClasses = 'bg-stone-100 text-stone-600 border-stone-300';
    dotColor = 'bg-stone-500';
  } else if (normalized === 'Declined') {
    styleClasses = 'bg-rose-50 text-rose-800 border-rose-300';
    dotColor = 'bg-rose-600';
  } else if (normalized === 'Withdrawn') {
    styleClasses = 'bg-stone-100 text-stone-600 border-stone-300 border-dashed';
    dotColor = 'bg-stone-500';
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
