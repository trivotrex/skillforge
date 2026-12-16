import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { AlertCircle, ArrowUpRight, MessageSquareWarning } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { SceneShell } from '../components/SceneShell';
import {
  ArpeggioWipe,
  CameraRig,
  FlashStinger,
  SplitTriptych,
} from '../components/interstitials';
import { PROMO_COPY, THEME_PALETTES } from '../data/promoContent';
import { FONT_DISPLAY, FONT_MONO, FONT_SANS } from '../lib/fonts';
import {
  FAST_TO_GLIDE,
  JAZZ_SPRING,
  SLAM_SPRING,
  SLOW_TO_FAST,
  camera3DTransform,
  jazzSpring,
  nonLinearInterpolate,
} from '../lib/motion';
import { beatToFrame } from '../lib/rhythm';

interface SceneProps {
  globalFrame: number;
  isVertical: boolean;
}

/**
 * Act 1 Scene 1 (Bars 0–4 | Frames 0..384 | Warm Campus Press Light):
 * - 0..48: "20 GROUP CHATS." slam
 * - 48..96: Staggered notification chaos (non-overlapping vertical stack on 9:16)
 * - 96..108: 12f FlashStinger "STILL NO MATCH."
 * - 108..192: Friction pills shatter -> collapse to 1px coral reticle
 * - 192..368: Precision SplitTriptych richly filled for both 16:9 and 9:16
 * - 368..384: Diagonal ArpeggioWipe into Brand Reveal
 */
export const HookScene: React.FC<SceneProps> = ({ globalFrame, isVertical }) => {
  const frame = useCurrentFrame(); // 0..384
  const t = THEME_PALETTES.light;

  const b2 = beatToFrame(2); // 48
  const b4 = beatToFrame(4); // 96
  const stingerEnd = b4 + 12; // 108
  const b6 = beatToFrame(6); // 144
  const b8 = beatToFrame(8); // 192
  const wipeStart = 368;

  const stageW = isVertical ? 1080 : 1920;
  const stageH = isVertical ? 1920 : 1080;
  const cx = stageW / 2;
  const cy = stageH / 2;

  // Sub-shot 1: Beats 0–2 (0..48)
  if (frame < b2) {
    const slam = jazzSpring(frame, 0, SLAM_SPRING);
    const secondLine = jazzSpring(frame, 10, SLAM_SPRING);

    return (
      <SceneShell globalFrame={globalFrame} isVertical={isVertical} theme="light">
        <CameraRig
          shotFrame={frame}
          duration={b2}
          dollyFrom={1}
          dollyTo={1.06}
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
                gap: 8,
              }}
            >
              <div
                style={{
                  fontFamily: FONT_DISPLAY,
                  fontSize: isVertical ? 116 : 148,
                  fontWeight: 900,
                  lineHeight: 0.92,
                  letterSpacing: '-0.045em',
                  color: t.fg,
                  transform: camera3DTransform({
                    perspective: 1400,
                    scale: interpolate(slam, [0, 1], [1.14, 1]),
                  }),
                }}
              >
                {PROMO_COPY.hook.slam1Top}
              </div>
              <div
                style={{
                  fontFamily: FONT_DISPLAY,
                  fontSize: isVertical ? 116 : 148,
                  fontWeight: 900,
                  lineHeight: 0.92,
                  letterSpacing: '-0.045em',
                  color: t.accent,
                  transform: `translateY(${interpolate(secondLine, [0, 1], [28, 0])}px)`,
                  opacity: interpolate(secondLine, [0, 0.25, 1], [0.4, 1, 1]),
                }}
              >
                {PROMO_COPY.hook.slam1Bottom}
              </div>
            </div>
          </AbsoluteFill>
        </CameraRig>
      </SceneShell>
    );
  }

  // Sub-shot 2: Beats 2–4 (48..96) — Non-overlapping staggered notifications on 9:16, diagonal on 16:9
  if (frame < b4) {
    const local = frame - b2;
    return (
      <SceneShell globalFrame={globalFrame} isVertical={isVertical} theme="light">
        <CameraRig
          shotFrame={local}
          duration={48}
          dollyFrom={0.99}
          dollyTo={1.04}
          dutchFromDeg={isVertical ? 0 : -1.2}
          dutchToDeg={isVertical ? 0 : 0.6}
        >
          {isVertical ? (
            <AbsoluteFill
              style={{
                justifyContent: 'center',
                alignItems: 'center',
                padding: '200px 56px 200px',
              }}
            >
              <div
                style={{
                  width: '100%',
                  maxWidth: 880,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 24,
                }}
              >
                {PROMO_COPY.hook.chatSpam.map((item, idx) => {
                  const delay = idx * 3;
                  const sp = jazzSpring(Math.max(0, local - delay), 0, JAZZ_SPRING);
                  const offsetX = idx % 2 === 0 ? -18 : 18;
                  const rot = idx % 2 === 0 ? -1.2 : 1.2;

                  return (
                    <div
                      key={item.id}
                      style={{
                        width: '100%',
                        padding: '22px 26px',
                        borderRadius: 18,
                        backgroundColor: t.surface,
                        border: `1.5px solid ${idx === 4 ? t.crimson : t.borderStrong}`,
                        boxShadow: `0 18px 36px -12px ${t.shadow}`,
                        transform: `translateX(${offsetX}px) rotate(${rot}deg) scale(${interpolate(
                          sp,
                          [0, 1],
                          [0.9, 1]
                        )})`,
                        opacity: local >= delay ? interpolate(sp, [0, 0.25, 1], [0.45, 1, 1]) : 0,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 8,
                            fontFamily: FONT_MONO,
                            fontSize: 14,
                            fontWeight: 700,
                            letterSpacing: '0.06em',
                            color: idx === 4 ? t.crimson : t.accent,
                          }}
                        >
                          <MessageSquareWarning size={16} strokeWidth={1.75} />
                          {item.source}
                        </span>
                        <span style={{ fontFamily: FONT_MONO, fontSize: 13, color: t.subtle }}>
                          {item.meta}
                        </span>
                      </div>
                      <div style={{ fontFamily: FONT_SANS, fontSize: 24, fontWeight: 700, color: t.fg }}>
                        {item.text}
                      </div>
                    </div>
                  );
                })}
              </div>
            </AbsoluteFill>
          ) : (
            <AbsoluteFill style={{ overflow: 'hidden' }}>
              {PROMO_COPY.hook.chatSpam.map((item, idx) => {
                const delay = idx * 3;
                if (local < delay) return null;
                const sp = jazzSpring(local, delay, JAZZ_SPRING);

                return (
                  <div
                    key={item.id}
                    style={{
                      position: 'absolute',
                      left: `${item.xPct}%`,
                      top: `${item.yPct}%`,
                      width: 440,
                      padding: '18px 22px',
                      borderRadius: 16,
                      backgroundColor: t.surface,
                      border: `1.5px solid ${idx === 4 ? t.crimson : t.borderStrong}`,
                      boxShadow: `0 18px 40px -12px ${t.shadow}`,
                      transform: `translate(-50%, -50%) rotate(${item.rotateDeg}deg) scale(${interpolate(
                        sp,
                        [0, 1],
                        [0.82, 1]
                      )})`,
                      opacity: interpolate(sp, [0, 0.25, 1], [0.45, 1, 1]),
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          fontFamily: FONT_MONO,
                          fontSize: 12,
                          fontWeight: 700,
                          letterSpacing: '0.06em',
                          color: idx === 4 ? t.crimson : t.accent,
                        }}
                      >
                        <MessageSquareWarning size={14} strokeWidth={1.75} />
                        {item.source}
                      </span>
                      <span style={{ fontFamily: FONT_MONO, fontSize: 12, color: t.subtle }}>
                        {item.meta}
                      </span>
                    </div>
                    <div style={{ fontFamily: FONT_SANS, fontSize: 20, fontWeight: 700, color: t.fg, lineHeight: 1.25 }}>
                      {item.text}
                    </div>
                  </div>
                );
              })}
            </AbsoluteFill>
          )}
        </CameraRig>
      </SceneShell>
    );
  }

  // Sub-shot 3: Beats 4–4.5 (96..108) — 12f FlashStinger "STILL NO MATCH."
  if (frame < stingerEnd) {
    return (
      <FlashStinger
        localFrame={frame - b4}
        duration={12}
        invertFrames={6}
        text={PROMO_COPY.hook.stinger}
        eyebrow={PROMO_COPY.hook.stingerEyebrow}
        theme="light"
        accent="coral"
        isVertical={isVertical}
      />
    );
  }

  // Sub-shot 4: Beats 4.5–8 (108..192) — Shatter -> radial 1px vector collapse into reticle
  if (frame < b8) {
    const isShatter = frame < b6;
    const shatterT = nonLinearInterpolate(frame, [stingerEnd, b6], [0, 1], FAST_TO_GLIDE);
    const collapseT = nonLinearInterpolate(frame, [b6, b8 - 2], [0, 1], SLOW_TO_FAST);
    const reticleProgress = nonLinearInterpolate(frame, [b6 + 16, b8], [0, 1], FAST_TO_GLIDE);

    return (
      <SceneShell globalFrame={globalFrame} isVertical={isVertical} theme="light">
        <AbsoluteFill style={{ overflow: 'hidden' }}>
          {!isShatter && (
            <svg
              width={stageW}
              height={stageH}
              style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 15 }}
            >
              {PROMO_COPY.hook.frictionPills.map((item) => {
                const startX = (item.xPct / 100) * stageW;
                const startY = (item.yPct / 100) * stageH;
                const curX = interpolate(collapseT, [0, 1], [startX, cx]);
                const curY = interpolate(collapseT, [0, 1], [startY, cy]);
                return (
                  <line
                    key={`vec-${item.id}`}
                    x1={cx}
                    y1={cy}
                    x2={curX}
                    y2={curY}
                    stroke={t.accent}
                    strokeWidth={1.5}
                    strokeOpacity={interpolate(collapseT, [0, 0.25, 0.92, 1], [0, 0.85, 0.7, 0])}
                  />
                );
              })}
            </svg>
          )}

          {PROMO_COPY.hook.frictionPills.map((item) => {
            const baseX = (item.xPct / 100) * stageW;
            const baseY = (item.yPct / 100) * stageH;
            const dx = baseX - cx;
            const dy = baseY - cy;

            const curX = isShatter
              ? cx + dx * interpolate(shatterT, [0, 1], [0.42, 1])
              : interpolate(collapseT, [0, 1], [baseX, cx]);
            const curY = isShatter
              ? cy + dy * interpolate(shatterT, [0, 1], [0.42, 1])
              : interpolate(collapseT, [0, 1], [baseY, cy]);

            const cardScale = isShatter
              ? interpolate(shatterT, [0, 1], [0.85, 1.04])
              : interpolate(collapseT, [0, 0.85, 1], [1.04, 0.3, 0]);
            const cardOpacity = isShatter
              ? 1
              : interpolate(collapseT, [0, 0.8, 1], [1, 0.85, 0]);

            return (
              <div
                key={item.id}
                style={{
                  position: 'absolute',
                  left: curX,
                  top: curY,
                  padding: '16px 24px',
                  borderRadius: 16,
                  backgroundColor: t.surface,
                  border: `1.5px solid ${t.accent}`,
                  boxShadow: `0 16px 32px -10px ${t.shadow}`,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 12,
                  transform: `translate(-50%, -50%) rotate(${
                    item.rotateDeg * (1 - collapseT)
                  }deg) scale(${cardScale})`,
                  opacity: cardOpacity,
                  zIndex: 10,
                }}
              >
                <AlertCircle size={18} strokeWidth={1.75} color={t.crimson} />
                <span
                  style={{
                    fontFamily: FONT_MONO,
                    fontSize: 20,
                    fontWeight: 700,
                    color: t.fg,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {item.label}
                </span>
              </div>
            );
          })}

          {!isShatter && reticleProgress > 0.01 && (
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                width: 96,
                height: 96,
                borderRadius: '9999px',
                border: `2px solid ${t.accent}`,
                backgroundColor: t.surface,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `translate(-50%, -50%) scale(${interpolate(
                  reticleProgress,
                  [0, 0.65, 1],
                  [0.25, 1.08, 1]
                )})`,
                opacity: reticleProgress,
                zIndex: 40,
              }}
            >
              <div style={{ width: 14, height: 14, borderRadius: 3, backgroundColor: t.accent }} />
            </div>
          )}
        </AbsoluteFill>
      </SceneShell>
    );
  }

  // Sub-shot 5: Bars 2–4 (192..384) — Richly Filled Precision SplitTriptych + ArpeggioWipe out
  const triptychFrame = frame - b8;
  const anchorSpring = jazzSpring(triptychFrame, 0, SLAM_SPRING);

  return (
    <AbsoluteFill>
      <SplitTriptych
        theme="light"
        isVertical={isVertical}
        accent="coral"
        duration={192}
        localFrame={triptychFrame}
        stripItems={PROMO_COPY.hook.roleTicker}
        stripLabel="CAMPUS ROLES"
        bottomMarquee={PROMO_COPY.hook.bottomMarquee}
      >
        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: isVertical ? 'stretch' : 'flex-start',
            gap: isVertical ? 28 : 22,
            maxWidth: isVertical ? 920 : 980,
            transform: `translateY(${interpolate(anchorSpring, [0, 1], [20, 0])}px)`,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div
              style={{
                display: 'inline-flex',
                alignSelf: 'flex-start',
                alignItems: 'center',
                gap: 8,
                padding: '7px 14px',
                borderRadius: 9999,
                backgroundColor: t.elevated,
                border: `1px solid ${t.borderStrong}`,
                fontFamily: FONT_MONO,
                fontSize: 13,
                fontWeight: 700,
                letterSpacing: '0.08em',
                color: t.fg,
              }}
            >
              <span style={{ width: 6, height: 6, borderRadius: '9999px', backgroundColor: t.crimson }} />
              <span>NO MORE GENERIC FORMS</span>
            </div>

            <div
              style={{
                fontFamily: FONT_DISPLAY,
                fontSize: isVertical ? 74 : 80,
                fontWeight: 900,
                lineHeight: 0.96,
                letterSpacing: '-0.04em',
                color: t.fg,
              }}
            >
              {PROMO_COPY.hook.anchorHeadline}{' '}
              <span style={{ color: t.accent }}>{PROMO_COPY.hook.anchorHighlight}</span>
            </div>
          </div>

          {/* Live Opportunity Board Cards filling the frame cleanly */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isVertical ? '1fr' : 'repeat(3, 1fr)',
              gap: isVertical ? 14 : 16,
              width: '100%',
            }}
          >
            {PROMO_COPY.brand.slices.map((item, idx) => (
              <GlassCard
                key={item.id}
                globalFrame={globalFrame}
                theme="light"
                accent={idx === 2 ? 'crimson' : 'coral'}
                borderRadius={18}
                padding={isVertical ? '20px 24px' : '18px 20px'}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    style={{
                      fontFamily: FONT_MONO,
                      fontSize: 12,
                      fontWeight: 700,
                      color: idx === 2 ? t.crimson : t.accent,
                      letterSpacing: '0.06em',
                    }}
                  >
                    {item.categoryPill}
                  </span>
                  <ArrowUpRight size={16} strokeWidth={1.75} color={t.muted} />
                </div>
                <div style={{ fontFamily: FONT_DISPLAY, fontSize: isVertical ? 24 : 20, fontWeight: 900, color: t.fg, lineHeight: 1.15 }}>
                  {item.title}
                </div>
                <div style={{ fontFamily: FONT_MONO, fontSize: 13, fontWeight: 700, color: t.muted }}>
                  {item.university} · {item.slots}
                </div>
              </GlassCard>
            ))}
          </div>
        </div>
      </SplitTriptych>

      {frame >= wipeStart && (
        <ArpeggioWipe
          localFrame={frame - wipeStart}
          duration={16}
          theme="light"
          accent="coral"
        />
      )}
    </AbsoluteFill>
  );
};
