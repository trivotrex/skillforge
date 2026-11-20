import React from 'react';

interface SkillForgeLogoProps {
  /** Size of the mark in pixels. */
  size?: number;
  /** Render the "SkillForge" wordmark next to the mark. */
  withWordmark?: boolean;
  className?: string;
  wordmarkClassName?: string;
}

/**
 * SkillForge identity mark: interlocking corner brackets around a terracotta keystone.
 */
export function SkillForgeLogo({
  size = 32,
  withWordmark = false,
  className = '',
  wordmarkClassName = '',
}: SkillForgeLogoProps) {
  const mark = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      role="img"
      aria-label="SkillForge"
      className="shrink-0"
    >
      <path
        d="M6 4H18A1 1 0 0 1 19 5V9A1 1 0 0 1 18 10H11.5A1.5 1.5 0 0 0 10 11.5V18A1 1 0 0 1 9 19H5A1 1 0 0 1 4 18V6A2 2 0 0 1 6 4Z"
        fill="var(--text-primary)"
      />
      <path
        d="M26 28H14A1 1 0 0 1 13 27V23A1 1 0 0 1 14 22H20.5A1.5 1.5 0 0 0 22 20.5V14A1 1 0 0 1 23 13H27A1 1 0 0 1 28 14V26A2 2 0 0 1 26 28Z"
        fill="var(--text-primary)"
      />
      <rect x="13" y="13" width="6" height="6" rx="1.5" fill="var(--sf-action)" />
    </svg>
  );

  if (!withWordmark) {
    return <span className={`inline-flex items-center ${className}`}>{mark}</span>;
  }

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      {mark}
      <span
        className={`font-semibold tracking-[-0.02em] text-[var(--text-primary)] leading-none ${wordmarkClassName}`}
      >
        Skill<span className="text-[var(--sf-action)]">Forge</span>
      </span>
    </span>
  );
}
