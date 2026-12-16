import React from 'react';
import { THEME_PALETTES, ThemeMode } from '../data/promoContent';
import { syncopatedHit } from '../lib/rhythm';

interface GlassCardProps {
  globalFrame: number;
  theme: ThemeMode;
  accent?: 'coral' | 'crimson' | 'neutral';
  borderRadius?: number;
  padding?: string | number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  globalFrame,
  theme,
  accent = 'neutral',
  borderRadius = 20,
  padding = 24,
  style,
  children,
}) => {
  const t = THEME_PALETTES[theme];
  const glint = syncopatedHit(globalFrame);
  const accentRgb =
    accent === 'crimson'
      ? t.crimsonRgb
      : accent === 'coral'
        ? t.accentRgb
        : theme === 'light'
          ? '31, 27, 22'
          : '239, 233, 222';

  const borderColor =
    accent === 'neutral'
      ? t.borderStrong
      : `rgba(${accentRgb}, ${0.32 + glint * 0.36})`;

  const boxShadow =
    theme === 'light'
      ? `0 16px 36px -12px ${t.shadow}`
      : `0 22px 48px -16px ${t.shadow}`;

  return (
    <div
      style={{
        position: 'relative',
        backgroundColor: t.surfaceTranslucent,
        borderRadius,
        border: `1px solid ${borderColor}`,
        boxShadow,
        padding,
        overflow: 'hidden',
        ...style,
      }}
    >
      {/* Crisp 1px top hairline accent glint */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: '10%',
          right: '10%',
          height: 1,
          background: `linear-gradient(90deg, transparent 0%, rgba(${accentRgb}, ${
            0.22 + glint * 0.48
          }) 50%, transparent 100%)`,
          pointerEvents: 'none',
        }}
      />
      {children}
    </div>
  );
};
