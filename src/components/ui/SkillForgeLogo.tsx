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

      {/* Unified anvil silhouette with a cut-in throat notch and flared base. */}
      <path
        d="M4.8 15.2C7.6 13.4 10.6 13.2 13.8 13.2H35.8C38.1 13.2 39.9 15 39.9 17.3V18.9C39.9 21.2 38.1 23 35.8 23H31.9L30.7 28.3L33.4 30.9H37.4C39.2 30.9 40.6 32.3 40.6 34.1V35.6C40.6 37.4 39.2 38.8 37.4 38.8H10.6C8.8 38.8 7.4 37.4 7.4 35.6V34.1C7.4 32.3 8.8 30.9 10.6 30.9H14.6L17.3 28.3L16.1 23H13.8C11.5 23 9.7 21.2 9.7 18.9V17.3C9.7 16.2 10.2 15.5 11.1 14.8Z"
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
