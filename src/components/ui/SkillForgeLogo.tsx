import React, { useId } from 'react';

interface SkillForgeLogoProps {
  /** Size of the mark in pixels. */
  size?: number;
  /** Render the "SkillForge" wordmark next to the mark. */
  withWordmark?: boolean;
  className?: string;
  wordmarkClassName?: string;
}

/**
 * SkillForge identity mark: an interlocking anvil with a rising spark, rendered
 * in a warm electric indigo → amber-gold gradient.
 */
export function SkillForgeLogo({
  size = 32,
  withWordmark = false,
  className = '',
  wordmarkClassName = '',
}: SkillForgeLogoProps) {
  const gradientId = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  const mark = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      role="img"
      aria-label="SkillForge"
      className="shrink-0"
    >
      <defs>
        <linearGradient id={gradientId} x1="6" y1="42" x2="42" y2="6" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FF5E3A" />
          <stop offset="0.55" stopColor="#FF7A5C" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* Unified anvil silhouette: horn, top face, throat, waist and flared base. */}
      <path
        d="M4.6 15.1c3-1.9 6.2-2.1 9.4-2.1H36c2.3 0 4.1 1.8 4.1 4.1v1.2c0 2.3-1.8 4.1-4.1 4.1h-3.3l-.9 8.5h4.2c1.6 0 2.9 1.3 2.9 2.9v1.5c0 1.6-1.3 2.9-2.9 2.9H10.5c-1.6 0-2.9-1.3-2.9-2.9v-1.5c0-1.6 1.3-2.9 2.9-2.9h4.1l-1-8.5h-3.4c-2.3 0-4.1-1.8-4.1-4.1v-1.2c0-1.1.5-2 1.5-2.8Z"
        fill={`url(#${gradientId})`}
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="0.5"
        strokeLinejoin="round"
      />

      {/* Rising forge spark */}
      <path
        d="M34.4 4.6l1.9 4.6 4.6 1.9-4.6 1.9-1.9 4.6-1.9-4.6-4.6-1.9 4.6-1.9 1.9-4.6Z"
        fill="#FCD34D"
      />
    </svg>
  );

  if (!withWordmark) {
    return <span className={`inline-flex items-center ${className}`}>{mark}</span>;
  }

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      {mark}
      <span
        className={`font-extrabold tracking-[-0.02em] text-white leading-none ${wordmarkClassName}`}
      >
        Skill<span className="text-amber-400">Forge</span>
      </span>
    </span>
  );
}
