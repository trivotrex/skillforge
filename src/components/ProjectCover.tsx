'use client';

import React from 'react';
import { useTheme } from '@/components/theme/ThemeProvider';

interface ProjectCoverProps {
  /** Stable seed (usually the project id) so a project always gets the same cover. */
  seed: string;
  /** Banner alt text when the seed is an uploaded image URL. */
  alt?: string;
  className?: string;
}

const LIGHT_ACCENTS = ['#e2502f', '#b45309', '#047857', '#7c3aed', '#0369a1', '#be123c'];
const DARK_ACCENTS = ['#ff5e3a', '#f59e0b', '#34d399', '#a78bfa', '#38bdf8', '#fb7185'];

function hashSeed(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 100000;
  }
  return hash;
}

/**
 * Deterministic geometric cover banner. Crisp vector shapes only — no imitation
 * illustration — so every project card carries a distinct, on-brand header.
 */
export function ProjectCover({ seed, alt = '', className = 'h-28' }: ProjectCoverProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const isUploadedImage =
    seed.startsWith('data:image/') || /^https?:\/\//i.test(seed);

  if (isUploadedImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={seed}
        alt={alt}
        loading="lazy"
        className={`w-full object-cover ${className}`}
      />
    );
  }

  const hash = hashSeed(seed);
  const accents = isDark ? DARK_ACCENTS : LIGHT_ACCENTS;
  const accent = accents[hash % accents.length];
  const motif = hash % 4;
  const gradientId = `sf-cover-${Math.abs(hash) % 100000}`;

  return (
    <svg
      viewBox="0 0 320 96"
      preserveAspectRatio="xMidYMid slice"
      className={`w-full ${className}`}
      role="img"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="320" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={isDark ? '#23202e' : '#fffdf8'} />
          <stop offset="1" stopColor={isDark ? '#14121a' : '#f5eee2'} />
        </linearGradient>
      </defs>
      <rect width="320" height="96" fill={`url(#${gradientId})`} />
      <g stroke={accent} fill="none" opacity="0.5">
        {motif === 0 &&
          [0, 1, 2, 3, 4].map((index) => (
            <circle key={index} cx="272" cy="52" r={18 + index * 16} strokeWidth="1" opacity={0.5 - index * 0.08} />
          ))}
        {motif === 1 &&
          [0, 1, 2, 3, 4, 5, 6, 7].map((index) => (
            <line
              key={index}
              x1={92 + index * 26}
              y1="8"
              x2={44 + index * 26}
              y2="88"
              strokeWidth="1"
              opacity={0.12 + (index % 3) * 0.1}
            />
          ))}
        {motif === 2 &&
          [0, 1, 2, 3].map((index) => (
            <rect
              key={index}
              x={200 + index * 22}
              y={10 + index * 12}
              width={120 - index * 26}
              height={74 - index * 20}
              rx="8"
              strokeWidth="1"
              opacity={0.45 - index * 0.08}
            />
          ))}
        {motif === 3 &&
          Array.from({ length: 30 }).map((_, index) => {
            const x = 24 + (index % 10) * 28;
            const y = 20 + Math.floor(index / 10) * 28;
            return <circle key={index} cx={x} cy={y} r={1.6} fill={accent} stroke="none" opacity={0.35} />;
          })}
      </g>
      <rect x="0" y="0" width="320" height="96" fill={isDark ? '#111016' : '#fffdf8'} opacity={isDark ? 0.35 : 0.18} />
    </svg>
  );
}
