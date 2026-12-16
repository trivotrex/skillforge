import React from 'react';
import { Lock, Moon, Sun } from 'lucide-react';
import { THEME_PALETTES, ThemeMode } from '../data/promoContent';
import { FONT_MONO } from '../lib/fonts';
import { syncopatedHit } from '../lib/rhythm';

export const BROWSER_BAR_HEIGHT = 48;

/**
 * Deterministic browser mockup geometry so the AnimatedCursor, Moon ThemeToggle
 * button, and ForgeEclipseOverlay share the exact same pixel origin, while keeping
 * 9:16 browsers strictly inside safe top (>= 110px) and bottom (>= 160px) zones.
 */
export function getBrowserStageMetrics(isVertical: boolean) {
  const width = isVertical ? 960 : 1380;
  const height = isVertical ? 880 : 590;
  const paddingTop = isVertical ? 268 : 124;
  const paddingBottom = isVertical ? 176 : 44;

  const stageW = isVertical ? 1080 : 1920;
  const stageH = isVertical ? 1920 : 1080;

  const browserLeft = (stageW - width) / 2;
  const availableH = stageH - paddingTop - paddingBottom;
  const browserTop = paddingTop + (availableH - height) / 2;

  // Toggle button sits at right: 20px inside 92px container
  const toggleLocalX = width - 78;
  const toggleLocalY = BROWSER_BAR_HEIGHT / 2;

  return {
    width,
    height,
    paddingTop,
    paddingBottom,
    browserLeft,
    browserTop,
    toggleLocalX,
    toggleLocalY,
    toggleScreenOrigin: {
      x: Math.round(browserLeft + toggleLocalX),
      y: Math.round(browserTop + toggleLocalY),
    },
  };
}

interface BrowserMockupProps {
  globalFrame: number;
  theme: ThemeMode;
  url?: string;
  width: number;
  height?: number;
  accent?: 'coral' | 'crimson';
  showThemeToggle?: boolean;
  themeToggleSpinDeg?: number;
  themeToggleScale?: number;
  overlayCursor?: React.ReactNode;
  children: React.ReactNode;
}

export const BrowserMockup: React.FC<BrowserMockupProps> = ({
  globalFrame,
  theme,
  url = 'skillforge.my.id',
  width,
  height,
  accent = 'coral',
  showThemeToggle = true,
  themeToggleSpinDeg = 0,
  themeToggleScale = 1,
  overlayCursor,
  children,
}) => {
  const t = THEME_PALETTES[theme];
  const glint = syncopatedHit(globalFrame);
  const accentRgb = accent === 'crimson' ? t.crimsonRgb : t.accentRgb;
  const accentHex = accent === 'crimson' ? t.crimson : t.accent;

  return (
    <div
      style={{
        width,
        height,
        backgroundColor: t.surface,
        borderRadius: 24,
        border: `1.5px solid ${t.borderStrong}`,
        boxShadow:
          theme === 'light'
            ? `0 28px 64px -18px ${t.shadow}`
            : `0 32px 72px -18px ${t.shadow}`,
        overflow: 'hidden',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Razor-thin 1px specular hairline accent */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: '8%',
          right: '8%',
          height: 1.5,
          background: `linear-gradient(90deg, transparent 0%, rgba(${accentRgb}, ${
            0.34 + glint * 0.52
          }) 50%, transparent 100%)`,
          pointerEvents: 'none',
          zIndex: 10,
        }}
      />

      {/* Browser top bar */}
      <div
        style={{
          height: BROWSER_BAR_HEIGHT,
          padding: '0 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: t.barBg,
          borderBottom: `1px solid ${t.border}`,
          flexShrink: 0,
        }}
      >
        {/* Window dots */}
        <div className="flex items-center gap-2" style={{ width: 92 }}>
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '9999px',
              backgroundColor: t.borderStrong,
            }}
          />
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '9999px',
              backgroundColor: t.borderStrong,
            }}
          />
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '9999px',
              backgroundColor: t.borderStrong,
            }}
          />
        </div>

        {/* Address Pill */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '5px 16px',
            borderRadius: 9999,
            backgroundColor: t.surface,
            border: `1px solid ${t.border}`,
            fontFamily: FONT_MONO,
            fontSize: 13,
            color: t.muted,
          }}
        >
          <Lock size={12} strokeWidth={1.75} color={accentHex} />
          <span>{url}</span>
        </div>

        {/* Right Controls: Live Website Theme Toggle + LIVE indicator */}
        <div className="flex items-center justify-end gap-3" style={{ width: 92 }}>
          {showThemeToggle && (
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                backgroundColor: t.surface,
                border: `1px solid ${
                  themeToggleSpinDeg > 1 ? t.accent : t.borderStrong
                }`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: theme === 'dark' ? t.accent : t.muted,
                transform: `rotate(${themeToggleSpinDeg}deg) scale(${themeToggleScale})`,
              }}
            >
              {theme === 'light' ? (
                <Moon size={15} strokeWidth={1.75} />
              ) : (
                <Sun size={15} strokeWidth={1.75} />
              )}
            </div>
          )}

          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 11,
              color: accentHex,
              letterSpacing: '0.08em',
              fontWeight: 700,
            }}
          >
            LIVE
          </span>
        </div>
      </div>

      {/* Main viewport */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        {children}
      </div>

      {/* Optional top-level cursor layer spanning both top bar & viewport */}
      {overlayCursor}
    </div>
  );
};
