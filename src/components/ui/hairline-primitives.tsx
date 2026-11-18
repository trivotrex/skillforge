import React from 'react';

interface HairlineCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
}

/** Hairline UI: one crisp architectural border with concentric inner radius. */
export function HairlineCard({
  children,
  className = '',
  innerClassName = '',
  ...rest
}: HairlineCardProps) {
  return (
    <div
      className={`rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-px ${className}`}
      {...rest}
    >
      <div className={`rounded-[calc(1rem-1px)] bg-[var(--bg-surface)] ${innerClassName}`}>
        {children}
      </div>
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
      className={`inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[10px] font-semibold tracking-tight text-[var(--text-secondary)] ${className}`}
    >
      {children}
    </span>
  );
}
