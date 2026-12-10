'use client';

import React from 'react';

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
  void showDot;
  const normalized = normalizeStatus(status);

  let toneTextClass = 'text-[var(--text-secondary)]';
  let toneDotClass = 'bg-[var(--text-muted)]';

  if (normalized === 'Open' || normalized === 'Accepted') {
    toneTextClass = 'text-[var(--sf-emerald-soft)]';
    toneDotClass = 'bg-[var(--sf-emerald)]';
  } else if (normalized === 'Shortlisted' || normalized === 'Interviewing') {
    toneTextClass = 'text-[var(--sf-action)]';
    toneDotClass = 'bg-[var(--sf-action)]';
  } else if (normalized === 'Pending') {
    toneTextClass = 'text-[var(--sf-gold)]';
    toneDotClass = 'bg-[var(--sf-gold)]';
  } else if (normalized === 'Filled' || normalized === 'Closed' || normalized === 'Withdrawn') {
    toneTextClass = 'text-[var(--text-muted)]';
    toneDotClass = 'bg-[var(--text-muted)]';
  } else if (normalized === 'Declined') {
    toneTextClass = 'text-[var(--sf-maroon)]';
    toneDotClass = 'bg-[var(--sf-maroon)]';
  }

  const sizeClasses =
    size === 'lg' ? 'text-[13px] gap-2' : size === 'md' ? 'text-xs gap-1.5' : 'text-[11px] gap-1.5';

  return (
    <span
      className={`inline-flex items-center font-medium tracking-tight select-none ${sizeClasses} ${toneTextClass} ${className}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${toneDotClass}`} aria-hidden="true" />
      <span>{normalized}</span>
    </span>
  );
}
