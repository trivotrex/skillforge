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
          <stop offset="0" stopColor="#4338ca" />
          <stop offset="0.52" stopColor="#2563eb" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
      </defs>

      {/* Anvil: top plate with horn */}
      <path
        d="M12 13.5h24a2 2 0 0 1 2 2v3.2a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2v-3.2a2 2 0 0 1 2-2Z"
        fill={`url(#${gradientId})`}
      />
      <path d="M10 15.6c-3.2 0-5.6-.9-6.6-1.9 1-1 3.4-1.9 6.6-1.9v3.8Z" fill={`url(#${gradientId})`} />

      {/* Anvil: waist */}
      <path d="M18.4 20.7h11.2l2.1 10.6H16.3l2.1-10.6Z" fill={`url(#${gradientId})`} />

      {/* Anvil: base */}
      <path
        d="M12.5 31.3h23a1.6 1.6 0 0 1 1.6 1.6v2.5a1.6 1.6 0 0 1-1.6 1.6h-23a1.6 1.6 0 0 1-1.6-1.6v-2.5a1.6 1.6 0 0 1 1.6-1.6Z"
        fill={`url(#${gradientId})`}
      />

      {/* Rising spark */}
      <path
        d="M34.4 4.6l1.9 4.6 4.6 1.9-4.6 1.9-1.9 4.6-1.9-4.6-4.6-1.9 4.6-1.9 1.9-4.6Z"
        fill="#fbbf24"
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
