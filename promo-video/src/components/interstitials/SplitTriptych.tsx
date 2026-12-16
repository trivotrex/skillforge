import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { THEME_PALETTES, ThemeMode } from '../../data/promoContent';
import { FONT_MONO } from '../../lib/fonts';
import {
  ANCHOR_SPRING,
  ECLIPSE_EASE,
  jazzSpring,
  nonLinearInterpolate,
} from '../../lib/motion';

interface SplitTriptychProps {
  theme: ThemeMode;
  isVertical: boolean;
  accent?: 'coral' | 'crimson';
  duration: number;
  localFrame?: number;
  stripItems: string[];
  stripLabel?: string;
  bottomMarquee: string;
  children: React.ReactNode;
}

/**
 * Slices the viewport into 3 asymmetric hairline-bordered panels inside 9:16
 * and 16:9 safe zones, with dense content in the middle panel so there is no
 * blank vertical void.
 */
export const SplitTriptych: React.FC<SplitTriptychProps> = ({
  theme,
  isVertical,
  accent = 'coral',
  duration,
  localFrame,
  stripItems,
  stripLabel = 'LIVE INDEX',
  bottomMarquee,
  children,
}) => {
  const ctxFrame = useCurrentFrame();
  const frame = localFrame ?? ctxFrame;
  const t = THEME_PALETTES[theme];
  const accentHex = accent === 'crimson' ? t.crimson : t.accent;

  const enter = jazzSpring(frame, 0, ANCHOR_SPRING);
  const creep = nonLinearInterpolate(frame, [0, Math.max(1, duration)], [0, 1], ECLIPSE_EASE);

  const stripProgress = nonLinearInterpolate(frame, [0, Math.max(1, duration)], [0, 1], ECLIPSE_EASE);
  const verticalStripOffset = interpolate(stripProgress, [0, 1], [0, -240]);
  const horizontalStripOffset = interpolate(stripProgress, [0, 1], [0, -340]);
  const marqueeOffset = interpolate(stripProgress, [0, 1], [-80, -760]);

  const repeatedItems = [...stripItems, ...stripItems, ...stripItems];
  const bottomHeight = isVertical ? 76 : 72;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: t.canvas,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        paddingTop: isVertical ? 176 : 64,
        paddingBottom: isVertical ? 168 : 0,
      }}
    >
      {/* Main Split Region */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: isVertical ? 'column' : 'row',
          borderTop: `1px solid ${t.borderStrong}`,
          minHeight: 0,
        }}
      >
        {/* Strip Panel */}
        <div
          style={{
            width: isVertical ? '100%' : '29%',
            height: isVertical ? 116 : '100%',
            backgroundColor: t.elevated,
            borderRight: isVertical ? 'none' : `1px solid ${t.borderStrong}`,
            borderBottom: isVertical ? `1px solid ${t.borderStrong}` : 'none',
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            transform: isVertical
              ? `translateY(${interpolate(enter, [0, 1], [-20, 0])}px)`
              : `translateX(${interpolate(enter, [0, 1], [-48, 0])}px)`,
          }}
        >
          <div
            style={{
              padding: isVertical ? '12px 24px 6px' : '20px 28px 14px',
              borderBottom: isVertical ? 'none' : `1px solid ${t.border}`,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontFamily: FONT_MONO,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: '0.1em',
              color: accentHex,
              flexShrink: 0,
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
            <span>{stripLabel}</span>
          </div>

          <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
            {isVertical ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '6px 24px',
                  whiteSpace: 'nowrap',
                  transform: `translate3d(${horizontalStripOffset}px, 0, 0)`,
                }}
              >
                {repeatedItems.map((item, idx) => (
                  <div
                    key={`${item}-${idx}`}
                    style={{
                      padding: '8px 16px',
                      borderRadius: 10,
                      backgroundColor: idx % 3 === 0 ? t.surface : t.inset,
                      border: `1px solid ${idx % 3 === 0 ? accentHex : t.borderStrong}`,
                      fontFamily: FONT_MONO,
                      fontSize: 15,
                      fontWeight: 700,
                      color: idx % 3 === 0 ? accentHex : t.fg,
                      flexShrink: 0,
                    }}
                  >
                    {item}
                  </div>
                ))}
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  padding: '20px 28px',
                  transform: `translate3d(0, ${verticalStripOffset}px, 0)`,
                }}
              >
                {repeatedItems.map((item, idx) => (
                  <div
                    key={`${item}-${idx}`}
                    style={{
                      padding: '14px 18px',
                      borderRadius: 12,
                      backgroundColor: idx % 3 === 0 ? t.surface : t.inset,
                      border: `1px solid ${idx % 3 === 0 ? accentHex : t.border}`,
                      fontFamily: FONT_MONO,
                      fontSize: 17,
                      fontWeight: 700,
                      color: idx % 3 === 0 ? accentHex : t.fg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>{item}</span>
                    <span style={{ color: t.subtle, fontSize: 12 }}>0{(idx % 6) + 1}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Main Focal Panel */}
        <div
          style={{
            flex: 1,
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: isVertical ? '28px 36px' : '40px 56px',
            transform: `scale(${interpolate(creep, [0, 1], [1, 1.03])})`,
          }}
        >
          {children}
        </div>
      </div>

      {/* Opposing Monospace Ticker Strip cleared safely above 9:16 bottom edge */}
      <div
        style={{
          height: bottomHeight,
          backgroundColor: t.barBg,
          borderTop: `1px solid ${t.borderStrong}`,
          borderBottom: isVertical ? `1px solid ${t.borderStrong}` : 'none',
          display: 'flex',
          alignItems: 'center',
          overflow: 'hidden',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 48,
            whiteSpace: 'nowrap',
            fontFamily: FONT_MONO,
            fontSize: isVertical ? 16 : 16,
            fontWeight: 700,
            letterSpacing: '0.1em',
            color: t.fg,
            transform: `translate3d(${marqueeOffset}px, 0, 0)`,
          }}
        >
          <span>{bottomMarquee}</span>
          <span style={{ color: accentHex }}>◆</span>
          <span>{bottomMarquee}</span>
          <span style={{ color: accentHex }}>◆</span>
          <span>{bottomMarquee}</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
