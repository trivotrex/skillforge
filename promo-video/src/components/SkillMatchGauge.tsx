import React from 'react';
import { THEME_PALETTES, ThemeMode } from '../data/promoContent';
import { FONT_MONO } from '../lib/fonts';

interface SkillMatchGaugeProps {
  theme: ThemeMode;
  pct: number;
  size: 'wide' | 'macro';
  isVertical: boolean;
  subtitle?: string;
  gradientId?: string;
}

/**
 * Shared 24-segment tick-dial radial gauge used identically in both wide
 * Establish/Payoff views and zoomed Macro Cutaways inside ReviewFitScene.
 */
export const SkillMatchGauge: React.FC<SkillMatchGaugeProps> = ({
  theme,
  pct,
  size,
  isVertical,
  subtitle = 'MATCH',
  gradientId = 'skillMatchDialGrad',
}) => {
  const t = THEME_PALETTES[theme];
  const clampedPct = Math.max(0, Math.min(100, pct));
  const displayPct = Math.round(clampedPct);

  const radius =
    size === 'macro' ? (isVertical ? 140 : 158) : isVertical ? 66 : 82;
  const strokeWidth = size === 'macro' ? 16 : 12;
  const padding = size === 'macro' ? 32 : 24;
  const svgSize = radius * 2 + padding * 2;
  const center = svgSize / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clampedPct / 100) * circumference;

  const totalTicks = 24;
  const litTicks = Math.round((clampedPct / 100) * totalTicks);
  const tickInner = radius + (size === 'macro' ? 17 : 12);
  const tickOuter = radius + (size === 'macro' ? 26 : 18);

  return (
    <div
      style={{
        position: 'relative',
        width: svgSize,
        height: svgSize,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <svg width={svgSize} height={svgSize}>
        {/* 24 Radial Hairline Tick Marks */}
        {Array.from({ length: totalTicks }, (_, i) => {
          const angle = ((i / totalTicks) * 360 - 90) * (Math.PI / 180);
          const isLit = i < litTicks;
          return (
            <line
              key={i}
              x1={center + Math.cos(angle) * tickInner}
              y1={center + Math.sin(angle) * tickInner}
              x2={center + Math.cos(angle) * tickOuter}
              y2={center + Math.sin(angle) * tickOuter}
              stroke={isLit ? t.crimson : t.borderStrong}
              strokeWidth={isLit ? (size === 'macro' ? 2.5 : 2) : 1.25}
              strokeLinecap="round"
            />
          );
        })}

        <g transform={`rotate(-90 ${center} ${center})`}>
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={t.accent} />
              <stop offset="100%" stopColor={t.crimson} />
            </linearGradient>
          </defs>
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="rgba(239, 233, 222, 0.10)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </g>
      </svg>

      <div style={{ position: 'absolute', textAlign: 'center' }}>
        <div
          className="tabular-nums"
          style={{
            fontFamily: FONT_MONO,
            fontSize: size === 'macro' ? (isVertical ? 78 : 90) : isVertical ? 38 : 46,
            fontWeight: 700,
            color: t.fg,
            lineHeight: 1,
          }}
        >
          {displayPct}%
        </div>
        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: size === 'macro' ? 15 : 12,
            fontWeight: 700,
            color: t.accent,
            letterSpacing: '0.12em',
            marginTop: size === 'macro' ? 8 : 5,
          }}
        >
          {subtitle}
        </div>
      </div>
    </div>
  );
};
