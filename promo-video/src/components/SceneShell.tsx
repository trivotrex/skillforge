import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { THEME_PALETTES, ThemeMode } from '../data/promoContent';
import { FONT_DISPLAY, FONT_MONO } from '../lib/fonts';
import { ANCHOR_SPRING, jazzSpring } from '../lib/motion';
import { syncopatedHit } from '../lib/rhythm';

interface SceneShellProps {
  globalFrame: number;
  isVertical: boolean;
  theme: ThemeMode;
  eyebrow?: string;
  headline?: string;
  accent?: 'coral' | 'crimson';
  showGrid?: boolean;
  children: React.ReactNode;
}

export const SceneShell: React.FC<SceneShellProps> = ({
  globalFrame,
  isVertical,
  theme,
  eyebrow,
  headline,
  accent = 'coral',
  showGrid = true,
  children,
}) => {
  const localFrame = useCurrentFrame();
  const t = THEME_PALETTES[theme];
  const glint = syncopatedHit(globalFrame);

  // Smooth optical grid drift without whole-frame bouncing
  const gridShiftX = (globalFrame * 0.22) % 72;
  const gridShiftY = (globalFrame * 0.11) % 72;

  const anchorSettle = jazzSpring(localFrame, 0, ANCHOR_SPRING);
  const headerY = interpolate(anchorSettle, [0, 1], [-10, 0]);
  const headerOpacity = interpolate(anchorSettle, [0, 0.25, 1], [0.4, 1, 1]);

  const accentHex = accent === 'crimson' ? t.crimson : t.accent;
  const accentRgb = accent === 'crimson' ? t.crimsonRgb : t.accentRgb;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: t.canvas,
        overflow: 'hidden',
      }}
    >
      {/* Clean 1px architectural drafting grid */}
      {showGrid && (
        <div
          style={{
            position: 'absolute',
            inset: -72,
            backgroundImage: `
              linear-gradient(to right, ${t.gridLine} 1px, transparent 1px),
              linear-gradient(to bottom, ${t.gridLine} 1px, transparent 1px)
            `,
            backgroundSize: '72px 72px',
            transform: `translate3d(${-gridShiftX}px, ${-gridShiftY}px, 0)`,
            maskImage:
              'radial-gradient(ellipse 84% 80% at 50% 50%, black 30%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 84% 80% at 50% 50%, black 30%, transparent 100%)',
          }}
        />
      )}

      {/* Subtle perimeter paper/studio vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(circle at 50% 50%, transparent 56%, ${t.vignette} 100%)`,
          pointerEvents: 'none',
        }}
      />

      {/* Quiet Editorial Anchor Header cleared below 9:16 Reels/TikTok safe margin */}
      {(eyebrow || headline) && (
        <div
          style={{
            position: 'absolute',
            top: isVertical ? 176 : 44,
            left: isVertical ? 52 : 84,
            right: isVertical ? 52 : 84,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: isVertical ? 10 : 8,
            transform: `translateY(${headerY}px)`,
            opacity: headerOpacity,
            zIndex: 35,
            pointerEvents: 'none',
          }}
        >
          {eyebrow && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: isVertical ? '7px 16px' : '6px 16px',
                borderRadius: 9999,
                backgroundColor: t.surface,
                border: `1px solid rgba(${accentRgb}, ${0.28 + glint * 0.36})`,
                fontFamily: FONT_MONO,
                fontSize: isVertical ? 15 : 13,
                fontWeight: 700,
                letterSpacing: '0.08em',
                color: t.fg,
              }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '9999px',
                  backgroundColor: accentHex,
                }}
              />
              <span>{eyebrow}</span>
            </div>
          )}

          {headline && (
            <div
              style={{
                fontFamily: FONT_DISPLAY,
                fontSize: isVertical ? 42 : 44,
                fontWeight: 900,
                lineHeight: 1.06,
                letterSpacing: '-0.03em',
                color: t.fg,
              }}
            >
              {headline}
            </div>
          )}
        </div>
      )}

      <AbsoluteFill>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};
