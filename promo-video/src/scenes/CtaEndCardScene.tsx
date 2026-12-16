import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { BrandMark } from '../components/BrandMark';
import { SceneShell } from '../components/SceneShell';
import { CameraRig } from '../components/interstitials';
import { PROMO_COPY, THEME_PALETTES } from '../data/promoContent';
import { FONT_DISPLAY, FONT_MONO } from '../lib/fonts';
import {
  ANCHOR_SPRING,
  GLIDE_IN_OUT,
  SLAM_SPRING,
  jazzSpring,
  nonLinearInterpolate,
} from '../lib/motion';

interface SceneProps {
  globalFrame: number;
  isVertical: boolean;
}

/**
 * Act 3 Scene 8 (Bars 26–28 | Frames 2496..2688 | Warm Charcoal Dark):
 * Instant stillness contrast after the montage with whisper-smooth 1.0 -> 1.03
 * push-in and a subtle 1.5px hairline border light-sweep across `skillforge.my.id`.
 */
export const CtaEndCardScene: React.FC<SceneProps> = ({
  globalFrame,
  isVertical,
}) => {
  const frame = useCurrentFrame(); // 0..192
  const t = THEME_PALETTES.dark;

  const logoSpring = jazzSpring(frame, 0, SLAM_SPRING);
  const ctaSpring = jazzSpring(frame, 10, ANCHOR_SPRING);
  const urlSpring = jazzSpring(frame, 18, ANCHOR_SPRING);

  const sweepProgress = nonLinearInterpolate(frame, [26, 138], [-30, 130], GLIDE_IN_OUT);

  return (
    <SceneShell globalFrame={globalFrame} isVertical={isVertical} theme="dark" showGrid={false}>
      <CameraRig
        shotFrame={frame}
        duration={192}
        dollyFrom={1}
        dollyTo={1.03}
        enterWhip="zoom"
        enterFrames={8}
      >
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            padding: isVertical ? '160px 56px 200px' : '80px 120px',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: isVertical ? 34 : 30,
              maxWidth: isVertical ? 900 : 1160,
              zIndex: 10,
            }}
          >
            <div style={{ transform: `scale(${interpolate(logoSpring, [0, 1], [1.08, 1])})` }}>
              <BrandMark
                theme="dark"
                iconSize={isVertical ? 76 : 86}
                wordmarkSize={isVertical ? 82 : 104}
              />
            </div>

            <div
              style={{
                fontFamily: FONT_DISPLAY,
                fontSize: isVertical ? 40 : 44,
                fontWeight: 800,
                lineHeight: 1.14,
                letterSpacing: '-0.025em',
                color: t.fg,
                transform: `translateY(${interpolate(ctaSpring, [0, 1], [14, 0])}px)`,
                opacity: interpolate(ctaSpring, [0, 0.25, 1], [0, 1, 1]),
              }}
            >
              {PROMO_COPY.cta.valueCta}
            </div>

            {/* Crisp hairline domain badge with subtle sweeping border & surface highlight */}
            <div
              style={{
                position: 'relative',
                padding: isVertical ? '22px 42px' : '22px 54px',
                borderRadius: 18,
                backgroundColor: t.surface,
                border: `1.5px solid ${t.accent}`,
                overflow: 'hidden',
                transform: `translateY(${interpolate(urlSpring, [0, 1], [14, 0])}px)`,
                opacity: interpolate(urlSpring, [0, 0.25, 1], [0, 1, 1]),
              }}
            >
              {/* Top border specular light-sweep */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: `${sweepProgress - 18}%`,
                  width: '36%',
                  height: 2,
                  background: `linear-gradient(90deg, transparent 0%, ${t.fg} 50%, transparent 100%)`,
                  pointerEvents: 'none',
                }}
              />
              {/* Bottom border specular light-sweep */}
              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: `${100 - sweepProgress - 18}%`,
                  width: '36%',
                  height: 2,
                  background: `linear-gradient(90deg, transparent 0%, ${t.crimson} 50%, transparent 100%)`,
                  pointerEvents: 'none',
                }}
              />
              {/* Subtle glass sheen across badge */}
              <div
                style={{
                  position: 'absolute',
                  top: -20,
                  bottom: -20,
                  left: `${sweepProgress}%`,
                  width: 96,
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(239, 233, 222, 0.14) 50%, transparent 100%)',
                  transform: 'skewX(-18deg)',
                  pointerEvents: 'none',
                }}
              />
              <span
                style={{
                  position: 'relative',
                  fontFamily: FONT_MONO,
                  fontSize: isVertical ? 46 : 54,
                  fontWeight: 700,
                  letterSpacing: '-0.02em',
                  color: t.fg,
                }}
              >
                {PROMO_COPY.cta.domain}
              </span>
            </div>

            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: isVertical ? 17 : 15,
                fontWeight: 600,
                letterSpacing: '0.1em',
                color: t.muted,
                opacity: interpolate(urlSpring, [0, 0.4, 1], [0, 1, 1]),
              }}
            >
              {PROMO_COPY.cta.footerNote}
            </div>
          </div>
        </AbsoluteFill>
      </CameraRig>
    </SceneShell>
  );
};
