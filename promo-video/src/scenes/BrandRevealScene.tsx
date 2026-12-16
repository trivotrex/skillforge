import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { ArrowUpRight, Users } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { GlassCard } from '../components/GlassCard';
import { SceneShell } from '../components/SceneShell';
import { CameraRig, FlashStinger } from '../components/interstitials';
import { PROMO_COPY, THEME_PALETTES } from '../data/promoContent';
import { FONT_DISPLAY, FONT_MONO, FONT_SANS } from '../lib/fonts';
import {
  ANCHOR_SPRING,
  FAST_TO_GLIDE,
  SLAM_SPRING,
  camera3DTransform,
  jazzSpring,
  nonLinearInterpolate,
} from '../lib/motion';
import { barToFrame } from '../lib/rhythm';

interface SceneProps {
  globalFrame: number;
  isVertical: boolean;
}

/**
 * Act 1 Scene 2 (Bars 4–8 | Frames 384..768 | Warm Campus Press Light):
 * - 0..96 (384..480): Single crisp SKILLFORGE wordmark slam + subtitle
 * - 96..360 (480..744): 3 spacious 88f audience slices [COMMITTEES] | [UKM / ORGS] | [COMPETITIONS]
 * - 360..384 (744..768): 24f FlashStinger "ONE PLATFORM." directly into Act 2
 * (Redundant 2nd & 3rd logo cards removed.)
 */
export const BrandRevealScene: React.FC<SceneProps> = ({
  globalFrame,
  isVertical,
}) => {
  const frame = useCurrentFrame(); // 0..384 (global 384..768)
  const t = THEME_PALETTES.light;

  const slicesStart = barToFrame(1); // 96
  const sliceDuration = 88;
  const stingerStart = slicesStart + sliceDuration * 3; // 360

  // Sub-shot 1: 0..96 — Hero Brand Slam
  if (frame < slicesStart) {
    const chromaticSplit = nonLinearInterpolate(frame, [0, 8], [14, 0], FAST_TO_GLIDE);
    const slam = jazzSpring(frame, 0, SLAM_SPRING);
    const subSpring = jazzSpring(frame, 18, ANCHOR_SPRING);

    return (
      <SceneShell globalFrame={globalFrame} isVertical={isVertical} theme="light">
        <CameraRig
          shotFrame={frame}
          duration={slicesStart}
          dollyFrom={1.06}
          dollyTo={1.0}
          enterWhip="zoom"
          enterFrames={8}
        >
          <AbsoluteFill
            style={{
              justifyContent: 'center',
              alignItems: 'center',
              padding: isVertical ? '160px 48px 180px' : '80px 120px',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: isVertical ? 28 : 24,
                transform: camera3DTransform({
                  perspective: 1400,
                  scale: interpolate(slam, [0, 1], [1.14, 1]),
                }),
              }}
            >
              <BrandMark
                theme="light"
                iconSize={isVertical ? 84 : 98}
                wordmarkSize={isVertical ? 90 : 124}
                chromaticSplitPx={chromaticSplit}
              />

              <div
                style={{
                  width: nonLinearInterpolate(
                    frame,
                    [6, 36],
                    [0, isVertical ? 460 : 620],
                    FAST_TO_GLIDE
                  ),
                  height: 2,
                  background: `linear-gradient(90deg, transparent 0%, ${t.accent} 32%, ${t.crimson} 68%, transparent 100%)`,
                }}
              />

              <div
                style={{
                  fontFamily: FONT_DISPLAY,
                  fontSize: isVertical ? 42 : 48,
                  fontWeight: 800,
                  letterSpacing: '-0.025em',
                  color: t.fg,
                  transform: `translateY(${interpolate(subSpring, [0, 1], [16, 0])}px)`,
                  opacity: interpolate(subSpring, [0, 0.25, 1], [0, 1, 1]),
                }}
              >
                {PROMO_COPY.brand.subtitle}
              </div>
            </div>
          </AbsoluteFill>
        </CameraRig>
      </SceneShell>
    );
  }

  // Sub-shot 2: 96..360 — 3 clean 88f audience slices [COMMITTEES] | [UKM / ORGS] | [COMPETITIONS]
  if (frame < stingerStart) {
    const sliceOffset = frame - slicesStart;
    const sliceIdx = Math.min(2, Math.floor(sliceOffset / sliceDuration));
    const sliceF = sliceOffset - sliceIdx * sliceDuration;
    const slice = PROMO_COPY.brand.slices[sliceIdx];
    const accentHex = slice.accent === 'crimson' ? t.crimson : t.accent;
    const accentBg = slice.accent === 'crimson' ? t.crimsonBg : t.accentBg;

    return (
      <SceneShell globalFrame={globalFrame} isVertical={isVertical} theme="light">
        <CameraRig
          shotFrame={sliceF}
          duration={sliceDuration}
          dollyFrom={0.99}
          dollyTo={1.035}
          enterWhip={sliceIdx % 2 === 0 ? 'up' : 'down'}
          enterFrames={8}
        >
          <AbsoluteFill
            style={{
              display: 'flex',
              flexDirection: isVertical ? 'column' : 'row',
            }}
          >
            {/* Dark Ink Editorial Slab (top-safe padded for 9:16 HUD clearance) */}
            <div
              style={{
                width: isVertical ? '100%' : '42%',
                height: isVertical ? 540 : '100%',
                backgroundColor: t.fg,
                color: t.canvas,
                padding: isVertical ? '196px 48px 48px' : '96px 72px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                borderRight: isVertical ? 'none' : `1px solid ${t.borderStrong}`,
                borderBottom: isVertical ? `1px solid ${t.borderStrong}` : 'none',
              }}
            >
              <div
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 15,
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  color: accentHex,
                }}
              >
                0{sliceIdx + 1} / 03 · BUILT FOR
              </div>

              <div
                style={{
                  fontFamily: FONT_DISPLAY,
                  fontSize: isVertical ? 76 : 84,
                  fontWeight: 900,
                  lineHeight: 0.94,
                  letterSpacing: '-0.04em',
                  color: t.canvas,
                }}
              >
                {slice.categoryPill}
              </div>

              <div style={{ height: 3, width: 96, backgroundColor: accentHex }} />
            </div>

            {/* Paper Surface Live Opportunity Card */}
            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: isVertical ? '48px 44px 176px' : '64px 72px',
              }}
            >
              <GlassCard
                globalFrame={globalFrame}
                theme="light"
                accent={slice.accent}
                borderRadius={24}
                padding={isVertical ? 40 : 48}
                style={{
                  width: '100%',
                  maxWidth: 780,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 28,
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <span
                    style={{
                      padding: '6px 14px',
                      borderRadius: 9999,
                      backgroundColor: accentBg,
                      border: `1px solid ${accentHex}`,
                      fontFamily: FONT_MONO,
                      fontSize: 13,
                      fontWeight: 700,
                      letterSpacing: '0.06em',
                      color: accentHex,
                    }}
                  >
                    {slice.categoryPill}
                  </span>
                  <ArrowUpRight size={20} strokeWidth={1.75} color={t.muted} />
                </div>

                <div>
                  <div
                    style={{
                      fontFamily: FONT_DISPLAY,
                      fontSize: isVertical ? 42 : 44,
                      fontWeight: 900,
                      lineHeight: 1.08,
                      letterSpacing: '-0.03em',
                      color: t.fg,
                    }}
                  >
                    {slice.title}
                  </div>
                  <div
                    style={{
                      fontFamily: FONT_SANS,
                      fontSize: 19,
                      color: t.muted,
                      marginTop: 8,
                    }}
                  >
                    {slice.university}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 pt-2 flex-wrap">
                  <div className="flex items-center gap-2.5">
                    {slice.tags.map((tag) => (
                      <span
                        key={tag}
                        style={{
                          padding: '8px 14px',
                          borderRadius: 10,
                          backgroundColor: t.inset,
                          border: `1px solid ${t.border}`,
                          fontFamily: FONT_SANS,
                          fontSize: 15,
                          fontWeight: 700,
                          color: t.fg,
                        }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontFamily: FONT_MONO,
                      fontSize: 15,
                      fontWeight: 700,
                      color: accentHex,
                    }}
                  >
                    <Users size={16} strokeWidth={1.75} />
                    {slice.slots}
                  </span>
                </div>
              </GlassCard>
            </div>
          </AbsoluteFill>
        </CameraRig>
      </SceneShell>
    );
  }

  // Sub-shot 3: 360..384 (24f) — "ONE PLATFORM." Smash-Cut directly into Act 2
  return (
    <FlashStinger
      localFrame={frame - stingerStart}
      duration={384 - stingerStart}
      invertFrames={6}
      text={PROMO_COPY.brand.dropStinger}
      eyebrow={PROMO_COPY.brand.dropStingerEyebrow}
      theme="light"
      accent="coral"
      isVertical={isVertical}
    />
  );
};
