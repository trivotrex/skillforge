import React, { useId } from 'react';

export type CampusVariant = 0 | 1 | 2 | 3 | 4 | 5;

interface CampusSceneProps {
  variant: CampusVariant;
  className?: string;
  /** Adds a bottom scrim so overlaid text keeps contrast. */
  scrim?: boolean;
  label?: string;
}

interface Palette {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  accent: string;
  silhouette: string;
}

const PALETTES: Record<CampusVariant, Palette> = {
  0: { skyTop: '#16162e', skyMid: '#6b3a2a', skyBottom: '#d98b52', accent: '#f4c542', silhouette: '#121018' },
  1: { skyTop: '#141a2e', skyMid: '#4a2a4a', skyBottom: '#c9714a', accent: '#f59e0b', silhouette: '#120f16' },
  2: { skyTop: '#1a1230', skyMid: '#5e2a2b', skyBottom: '#cf7a3f', accent: '#ef4444', silhouette: '#140e12' },
  3: { skyTop: '#0f1a2e', skyMid: '#24455f', skyBottom: '#7fb0c9', accent: '#38bdf8', silhouette: '#0d131a' },
  4: { skyTop: '#201226', skyMid: '#5f2a20', skyBottom: '#dd8a4a', accent: '#fb923c', silhouette: '#150d12' },
  5: { skyTop: '#0f1a24', skyMid: '#2a453a', skyBottom: '#c9a05a', accent: '#34d399', silhouette: '#0c1214' },
};

/**
 * Editorial vector campus scene. Flat geometric architecture on a warm dawn
 * palette — crisp shapes rather than photo imitation, so it reads intentionally
 * at hero scale and as a small thumbnail.
 */
export function CampusScene({ variant, className = '', scrim = true, label }: CampusSceneProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const skyId = `sky-${uid}`;
  const hazeId = `haze-${uid}`;
  const palette = PALETTES[variant];

  return (
    <svg
      viewBox="0 0 800 500"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      role="img"
      aria-label={label ?? 'Campus scene'}
    >
      <defs>
        <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="500" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={palette.skyTop} />
          <stop offset="0.55" stopColor={palette.skyMid} />
          <stop offset="1" stopColor={palette.skyBottom} />
        </linearGradient>
        <radialGradient id={hazeId} cx="0.72" cy="0.38" r="0.5">
          <stop offset="0" stopColor={palette.accent} stopOpacity="0.55" />
          <stop offset="1" stopColor={palette.accent} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${skyId}-scrim`} x1="0" y1="250" x2="0" y2="500" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#020617" stopOpacity="0" />
          <stop offset="1" stopColor="#020617" stopOpacity="0.86" />
        </linearGradient>
      </defs>

      <rect width="800" height="500" fill={`url(#${skyId})`} />
      <rect width="800" height="500" fill={`url(#${hazeId})`} />

      {/* sun */}
      <circle cx="592" cy="168" r="54" fill={palette.accent} opacity="0.28" />
      <circle cx="592" cy="168" r="24" fill={palette.accent} opacity="0.5" />

      {/* distant horizon */}
      <path d="M0 322 L120 300 L240 316 L360 292 L480 314 L620 296 L800 320 L800 500 L0 500 Z" fill={palette.silhouette} opacity="0.55" />

      {variant === 0 && (
        <g>
          <rect x="150" y="246" width="520" height="16" rx="3" fill={palette.silhouette} />
          <rect x="178" y="262" width="464" height="150" fill={palette.silhouette} opacity="0.94" />
          {Array.from({ length: 7 }).map((_, i) => (
            <rect key={i} x={206 + i * 62} y="286" width="26" height="126" fill={palette.accent} opacity={0.16 + (i % 3) * 0.08} />
          ))}
          <rect x="172" y="412" width="476" height="14" rx="4" fill={palette.silhouette} />
          <circle cx="120" cy="360" r="46" fill={palette.silhouette} opacity="0.9" />
          <rect x="114" y="360" width="12" height="80" fill={palette.silhouette} />
        </g>
      )}

      {variant === 1 && (
        <g>
          <rect x="300" y="220" width="200" height="196" fill={palette.silhouette} opacity="0.96" />
          <rect x="330" y="168" width="140" height="60" fill={palette.silhouette} />
          <rect x="356" y="120" width="88" height="54" fill={palette.silhouette} />
          <path d="M384 96 L428 96 L436 120 L376 120 Z" fill={palette.accent} opacity="0.8" />
          {Array.from({ length: 4 }).map((_, row) =>
            Array.from({ length: 5 }).map((__, col) => (
              <rect
                key={`${row}-${col}`}
                x={318 + col * 36}
                y={244 + row * 38}
                width="20"
                height="26"
                fill={palette.accent}
                opacity={0.12 + ((row + col) % 3) * 0.1}
              />
            ))
          )}
          <rect x="256" y="410" width="288" height="14" rx="4" fill={palette.silhouette} />
        </g>
      )}

      {variant === 2 && (
        <g>
          <path d="M232 258 L568 258 L512 196 L288 196 Z" fill={palette.silhouette} />
          <path d="M288 196 L512 196 L474 152 L326 152 Z" fill={palette.silhouette} opacity="0.92" />
          <rect x="300" y="258" width="200" height="158" fill={palette.silhouette} opacity="0.94" />
          {Array.from({ length: 4 }).map((_, i) => (
            <rect key={i} x={318 + i * 44} y="290" width="22" height="126" fill={palette.accent} opacity={0.14 + (i % 2) * 0.1} />
          ))}
          <rect x="376" y="300" width="48" height="116" fill={palette.accent} opacity="0.22" />
          <rect x="268" y="416" width="264" height="14" rx="4" fill={palette.silhouette} />
        </g>
      )}

      {variant === 3 && (
        <g>
          <rect x="286" y="150" width="228" height="266" fill={palette.silhouette} opacity="0.96" />
          {Array.from({ length: 7 }).map((_, i) => (
            <rect key={i} x="300" y={172 + i * 34} width="200" height="14" fill={palette.accent} opacity={0.12 + (i % 3) * 0.08} />
          ))}
          <rect x="214" y="300" width="72" height="116" fill={palette.silhouette} opacity="0.85" />
          <rect x="514" y="272" width="80" height="144" fill={palette.silhouette} opacity="0.85" />
          <rect x="252" y="416" width="296" height="14" rx="4" fill={palette.silhouette} />
        </g>
      )}

      {variant === 4 && (
        <g>
          <rect x="300" y="132" width="200" height="284" fill={palette.silhouette} opacity="0.95" />
          {Array.from({ length: 8 }).map((_, row) =>
            Array.from({ length: 5 }).map((__, col) => (
              <rect
                key={`${row}-${col}`}
                x={316 + col * 36}
                y={154 + row * 32}
                width="22"
                height="18"
                fill={palette.accent}
                opacity={0.1 + ((row * 5 + col) % 4) * 0.08}
              />
            ))
          )}
          <rect x="360" y="108" width="80" height="24" fill={palette.silhouette} />
          <rect x="392" y="88" width="16" height="20" fill={palette.accent} opacity="0.7" />
          <rect x="268" y="416" width="264" height="14" rx="4" fill={palette.silhouette} />
        </g>
      )}

      {variant === 5 && (
        <g>
          <rect x="214" y="250" width="372" height="166" fill={palette.silhouette} opacity="0.94" />
          <path d="M330 416 L330 316 A70 70 0 0 1 470 316 L470 416 Z" fill={palette.skyMid} opacity="0.85" />
          <path d="M330 416 L330 316 A70 70 0 0 1 470 316 L470 416 Z" fill="none" stroke={palette.accent} strokeWidth="4" opacity="0.4" />
          <rect x="198" y="238" width="404" height="16" rx="4" fill={palette.silhouette} />
          {Array.from({ length: 6 }).map((_, i) => (
            <rect key={i} x={238 + i * 58} y="272" width="22" height="30" fill={palette.accent} opacity={0.12 + (i % 2) * 0.1} />
          ))}
          <rect x="176" y="416" width="448" height="14" rx="4" fill={palette.silhouette} />
        </g>
      )}

      {/* foreground trees */}
      <g fill={palette.silhouette} opacity="0.92">
        <path d="M92 500 L92 396 L70 396 L96 330 L122 396 L100 396 L100 500 Z" />
        <path d="M708 500 L708 410 L688 410 L712 352 L736 410 L716 410 L716 500 Z" />
      </g>

      {scrim && <rect x="0" y="250" width="800" height="250" fill={`url(#${skyId}-scrim)`} />}
    </svg>
  );
}
