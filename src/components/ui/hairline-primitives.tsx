import React from 'react';

interface HairlineCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
}

/** Hairline UI: one crisp architectural border without nested double wrappers. */
export function HairlineCard({
  children,
  className = '',
  innerClassName = '',
  ...rest
}: HairlineCardProps) {
  return (
    <div
      className={`rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] ${className} ${innerClassName}`}
      {...rest}
    >
      {children}
    </div>
  );
}

export function HairlineDivider({ className = '' }: { className?: string }) {
  return (
    <div
      role="separator"
      className={`h-px w-full bg-[var(--border-subtle)] ${className}`}
    />
  );
}

export function HairlineBadge({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] ${className}`}
    >
      {children}
    </span>
  );
}
