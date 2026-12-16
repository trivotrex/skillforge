import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { CheckCircle2, Code2 } from 'lucide-react';
import { AnimatedCursor } from '../components/AnimatedCursor';
import { BrowserMockup, getBrowserStageMetrics } from '../components/BrowserMockup';
import { GlassCard } from '../components/GlassCard';
import { SceneShell } from '../components/SceneShell';
import {
  ArpeggioWipe,
  CameraRig,
  MacroLensCutaway,
  SplitTriptych,
} from '../components/interstitials';
import { PROMO_COPY, THEME_PALETTES } from '../data/promoContent';
import { FONT_DISPLAY, FONT_MONO, FONT_SANS } from '../lib/fonts';
import {
  FAST_TO_GLIDE,
  JAZZ_SPRING,
  camera3DTransform,
  jazzSpring,
  nonLinearInterpolate,
} from '../lib/motion';
import { syncopatedHit } from '../lib/rhythm';

interface SceneProps {
  globalFrame: number;
  isVertical: boolean;
}

/**
 * Act 2 Feature 1 (Bars 8–12 | Frames 768..1152 | Warm Campus Press Light):
 * - 0..96: Establish Wide (all roles & Frontend Dev Required Skills populate immediately; 11 Open Slots badge)
 * - 96..192: Macro Cutaway (cursor offset to bottom-right lip so slot counts are never covered)
 * - 192..288: SplitTriptych richly stacked on 9:16
 * - 288..384: Payoff Wide (11 Open Slots badge + skills populated cleanly on 9:16 & 16:9) -> ArpeggioWipe (366..384)
 */
export const PostRolesScene: React.FC<SceneProps> = ({
  globalFrame,
  isVertical,
}) => {
  const frame = useCurrentFrame(); // 0..384
  const t = THEME_PALETTES.light;
  const glint = syncopatedHit(globalFrame);
  const metrics = getBrowserStageMetrics(isVertical);

  // Sub-shot 1: Establish Wide (0..96) — Roles & Required Skills populate immediately (populated by f780)
  if (frame < 96) {
    const badgeSpring = jazzSpring(frame, 8, JAZZ_SPRING);

    return (
      <SceneShell
        globalFrame={globalFrame}
        isVertical={isVertical}
        theme="light"
        eyebrow={PROMO_COPY.postRoles.eyebrow}
        headline={PROMO_COPY.postRoles.headline}
        accent="coral"
      >
        <CameraRig
          shotFrame={frame}
          duration={96}
          dollyFrom={0.99}
          dollyTo={1.045}
          enterWhip="left"
          enterFrames={10}
        >
          <AbsoluteFill
            style={{
              justifyContent: 'center',
              alignItems: 'center',
              paddingTop: metrics.paddingTop,
              paddingBottom: metrics.paddingBottom,
            }}
          >
            <div style={{ transform: camera3DTransform({ perspective: 1400, rx: 4, ry: -5 }) }}>
              <BrowserMockup
                globalFrame={globalFrame}
                theme="light"
                url={PROMO_COPY.postRoles.url}
                width={metrics.width}
                height={metrics.height}
                accent="coral"
              >
                <div
                  style={{
                    padding: isVertical ? '28px 28px' : '32px 44px',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: isVertical ? 20 : 20,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: isVertical ? 'column' : 'row',
                      alignItems: isVertical ? 'flex-start' : 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <div>
                      <div style={{ fontFamily: FONT_DISPLAY, fontSize: 36, fontWeight: 900, letterSpacing: '-0.03em', color: t.fg }}>
                        {PROMO_COPY.postRoles.eventTitle}
                      </div>
                      <div style={{ fontFamily: FONT_SANS, fontSize: 16, color: t.muted, marginTop: 4 }}>
                        {PROMO_COPY.postRoles.eventMeta}
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '8px 16px',
                        borderRadius: 9999,
                        backgroundColor: t.crimsonBg,
                        border: `1px solid ${t.borderCrimson}`,
                        fontFamily: FONT_MONO,
                        fontSize: 14,
                        fontWeight: 700,
                        color: t.crimson,
                        opacity: frame >= 8 ? interpolate(badgeSpring, [0, 0.3, 1], [0, 1, 1]) : 0,
                      }}
                    >
                      <CheckCircle2 size={16} strokeWidth={1.75} />
                      <span>{PROMO_COPY.postRoles.verifiedBadge}</span>
                    </div>
                  </div>

                  {/* 4 Role Cards cascading quickly */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: isVertical ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)',
                      gap: 16,
                    }}
                  >
                    {PROMO_COPY.postRoles.roles.map((role, idx) => {
                      const delay = idx * 3;
                      const sp = jazzSpring(Math.max(0, frame - delay), 0, JAZZ_SPRING);
                      const isSelected = idx === 0;

                      return (
                        <div
                          key={role.id}
                          style={{
                            padding: '20px',
                            borderRadius: 16,
                            backgroundColor: isSelected ? t.accentBg : t.elevated,
                            border: `1.5px solid ${isSelected ? t.accent : t.border}`,
                            transform: `translateY(${interpolate(sp, [0, 1], [12, 0])}px)`,
                            opacity: frame >= delay ? interpolate(sp, [0, 0.25, 1], [0.4, 1, 1]) : 0,
                          }}
                        >
                          <div style={{ fontFamily: FONT_DISPLAY, fontSize: 20, fontWeight: 800, color: t.fg, marginBottom: 4 }}>
                            {role.name}
                          </div>
                          <div
                            className="tabular-nums"
                            style={{
                              fontFamily: FONT_MONO,
                              fontSize: 14,
                              fontWeight: 700,
                              color: isSelected ? t.accent : t.crimson,
                            }}
                          >
                            {role.slots} open slots
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Required Skills Box populated right from the start */}
                  <GlassCard
                    globalFrame={globalFrame}
                    theme="light"
                    accent="coral"
                    padding={isVertical ? '24px' : '24px 28px'}
                    style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
                  >
                    <div className="flex items-center gap-3">
                      <Code2 size={18} strokeWidth={1.75} color={t.accent} />
                      <span style={{ fontFamily: FONT_DISPLAY, fontSize: 21, fontWeight: 800, color: t.fg }}>
                        Frontend Dev · {PROMO_COPY.postRoles.selectedRoleTitle}
                      </span>
                    </div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: 12,
                      }}
                    >
                      {PROMO_COPY.postRoles.requiredSkills.map((sk, idx) => {
                        const delay = idx * 3;
                        const sp = jazzSpring(Math.max(0, frame - delay), 0, JAZZ_SPRING);
                        return (
                          <div
                            key={sk}
                            style={{
                              padding: '14px 16px',
                              borderRadius: 12,
                              backgroundColor: t.surface,
                              border: `1px solid ${t.borderStrong}`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              opacity: frame >= delay ? interpolate(sp, [0, 0.25, 1], [0.45, 1, 1]) : 0,
                              transform: `translateY(${interpolate(sp, [0, 1], [10, 0])}px)`,
                            }}
                          >
                            <span style={{ fontFamily: FONT_SANS, fontSize: 18, fontWeight: 700, color: t.fg }}>
                              {sk}
                            </span>
                            <span style={{ fontFamily: FONT_MONO, fontSize: 12, fontWeight: 700, color: t.crimson }}>
                              REQ
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </GlassCard>
                </div>
              </BrowserMockup>
            </div>
          </AbsoluteFill>
        </CameraRig>
      </SceneShell>
    );
  }

  // Sub-shot 2: 96..192 — Macro Cutaway: Cursor hits bottom-right edge of role pills cleanly
  if (frame < 192) {
    const local = frame - 96;
    const activeRoleIdx = local >= 56 ? 2 : local >= 30 ? 1 : 0;
    const activeRole = PROMO_COPY.postRoles.roles[activeRoleIdx];
    const roleClickFrames = [12, 30, 56];
    const roleSwitchLocal = local - (activeRoleIdx === 2 ? 56 : activeRoleIdx === 1 ? 30 : 12);

    const macroW = isVertical ? 880 : 1060;
    // Cursor parked at bottom-right lip of each role box so slot numbers are 100% uncovered
    const cardSpots = isVertical
      ? [
          { x: 268, y: 128 },
          { x: 548, y: 128 },
          { x: 826, y: 128 },
        ]
      : [
          { x: 320, y: 138 },
          { x: 656, y: 138 },
          { x: 992, y: 138 },
        ];

    let cursorX = cardSpots[0].x;
    const cursorY = cardSpots[0].y;
    if (local < 30) {
      const p = nonLinearInterpolate(local, [18, 30], [0, 1], FAST_TO_GLIDE);
      cursorX = interpolate(p, [0, 1], [cardSpots[0].x, cardSpots[1].x]);
    } else if (local < 56) {
      const p = nonLinearInterpolate(local, [42, 56], [0, 1], FAST_TO_GLIDE);
      cursorX = interpolate(p, [0, 1], [cardSpots[1].x, cardSpots[2].x]);
    } else {
      cursorX = cardSpots[2].x;
    }

    return (
      <MacroLensCutaway
        theme="light"
        isVertical={isVertical}
        accent="coral"
        tag={PROMO_COPY.postRoles.macroTag}
        duration={96}
        localFrame={local}
        dollyFrom={0.98}
        dollyTo={1.06}
        rx={5}
        ry={-7}
        rzFrom={-1.8}
        rzTo={0.4}
      >
        <div
          style={{
            position: 'relative',
            width: macroW,
            padding: isVertical ? 32 : 40,
            borderRadius: 28,
            backgroundColor: t.surface,
            border: `1.5px solid ${t.borderStrong}`,
            boxShadow: `0 32px 68px -18px ${t.shadow}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 28,
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
            {PROMO_COPY.postRoles.roles.slice(0, 3).map((r, idx) => {
              const selected = idx === activeRoleIdx;
              return (
                <div
                  key={r.id}
                  style={{
                    padding: isVertical ? '22px 18px' : '24px 24px',
                    borderRadius: 18,
                    backgroundColor: selected ? t.accent : t.elevated,
                    border: `1.5px solid ${selected ? t.accent : t.borderStrong}`,
                    color: selected ? t.onSolid : t.fg,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <div style={{ fontFamily: FONT_DISPLAY, fontSize: isVertical ? 26 : 28, fontWeight: 900, lineHeight: 1.1 }}>
                    {r.name}
                  </div>
                  <div className="tabular-nums" style={{ fontFamily: FONT_MONO, fontSize: 14, fontWeight: 700, opacity: selected ? 0.92 : 0.72 }}>
                    {r.slots} OPEN SLOTS
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 18, paddingTop: 8 }}>
            {activeRole.skills.map((skill, idx) => {
              const sp = jazzSpring(Math.max(0, roleSwitchLocal), idx * 4, JAZZ_SPRING);
              const fanRot = (idx - 1) * 3.5;
              return (
                <div
                  key={`${activeRole.id}-${skill}`}
                  style={{
                    padding: isVertical ? '26px 20px' : '28px 24px',
                    borderRadius: 18,
                    backgroundColor: t.elevated,
                    border: `1.5px solid rgba(${t.accentRgb}, ${0.35 + glint * 0.3})`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    transform: `translateY(${interpolate(sp, [0, 1], [24, 0])}px) rotate(${
                      fanRot * interpolate(sp, [0, 1], [0, 1])
                    }deg)`,
                    opacity: interpolate(sp, [0, 0.25, 1], [0.35, 1, 1]),
                  }}
                >
                  <span style={{ fontFamily: FONT_MONO, fontSize: 12, fontWeight: 700, color: t.crimson }}>
                    REQUIRED SKILL 0{idx + 1}
                  </span>
                  <span style={{ fontFamily: FONT_DISPLAY, fontSize: isVertical ? 28 : 32, fontWeight: 900, color: t.fg }}>
                    {skill}
                  </span>
                </div>
              );
            })}
          </div>

          <AnimatedCursor
            frame={local}
            theme="light"
            x={cursorX}
            y={cursorY}
            clickFrames={roleClickFrames}
            rippleColor={t.accent}
          />
        </div>
      </MacroLensCutaway>
    );
  }

  // Sub-shot 3: 192..288 — SplitTriptych densely filled for 9:16 & 16:9
  if (frame < 288) {
    return (
      <SplitTriptych
        theme="light"
        isVertical={isVertical}
        accent="coral"
        duration={96}
        localFrame={frame - 192}
        stripItems={PROMO_COPY.postRoles.roleTicker}
        stripLabel="ROLE TEMPLATES"
        bottomMarquee={PROMO_COPY.postRoles.bottomMarquee}
      >
        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: isVertical ? 24 : 24,
            maxWidth: 920,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div
              style={{
                fontFamily: FONT_DISPLAY,
                fontSize: isVertical ? 68 : 76,
                fontWeight: 900,
                lineHeight: 0.96,
                letterSpacing: '-0.04em',
                color: t.fg,
              }}
            >
              {PROMO_COPY.postRoles.triptychHeadline}
            </div>
            <div style={{ fontFamily: FONT_SANS, fontSize: isVertical ? 25 : 24, color: t.muted, lineHeight: 1.35 }}>
              {PROMO_COPY.postRoles.triptychSub}
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isVertical ? '1fr' : 'repeat(2, 1fr)',
              gap: 14,
            }}
          >
            {PROMO_COPY.postRoles.roles.slice(0, isVertical ? 3 : 2).map((role, idx) => (
              <GlassCard
                key={role.id}
                globalFrame={globalFrame}
                theme="light"
                accent={idx === 0 ? 'coral' : 'crimson'}
                padding="20px 24px"
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}
              >
                <div>
                  <div style={{ fontFamily: FONT_DISPLAY, fontSize: 23, fontWeight: 900, color: t.fg }}>
                    {role.name}
                  </div>
                  <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: t.muted, marginTop: 4 }}>
                    {role.skills.join(' · ')}
                  </div>
                </div>
                <div
                  className="tabular-nums"
                  style={{
                    padding: '7px 14px',
                    borderRadius: 9999,
                    backgroundColor: t.crimsonBg,
                    border: `1px solid ${t.borderCrimson}`,
                    fontFamily: FONT_MONO,
                    fontSize: 13,
                    fontWeight: 700,
                    color: t.crimson,
                    flexShrink: 0,
                  }}
                >
                  {role.slots} SLOTS
                </div>
              </GlassCard>
            ))}
          </div>
        </div>
      </SplitTriptych>
    );
  }

  // Sub-shot 4: 288..384 — Payoff Wide (cleanly populated on both 16:9 & 9:16) + ArpeggioWipe (366..384)
  const payoffLocal = frame - 288;
  return (
    <SceneShell
      globalFrame={globalFrame}
      isVertical={isVertical}
      theme="light"
      eyebrow={PROMO_COPY.postRoles.eyebrow}
      headline={PROMO_COPY.postRoles.headline}
      accent="coral"
    >
      <CameraRig
        shotFrame={payoffLocal}
        duration={96}
        dollyFrom={0.97}
        dollyTo={1.03}
        enterWhip="zoom"
        enterFrames={8}
      >
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            paddingTop: metrics.paddingTop,
            paddingBottom: metrics.paddingBottom,
          }}
        >
          <BrowserMockup
            globalFrame={globalFrame}
            theme="light"
            url={PROMO_COPY.postRoles.url}
            width={metrics.width}
            height={metrics.height}
            accent="coral"
          >
            <div
              style={{
                padding: isVertical ? '28px 28px' : '32px 44px',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 18,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexDirection: isVertical ? 'column' : 'row',
                  alignItems: isVertical ? 'flex-start' : 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontFamily: FONT_DISPLAY, fontSize: 36, fontWeight: 900, color: t.fg }}>
                    {PROMO_COPY.postRoles.eventTitle}
                  </div>
                  <div style={{ fontFamily: FONT_SANS, fontSize: 16, color: t.muted, marginTop: 4 }}>
                    {PROMO_COPY.postRoles.eventMeta}
                  </div>
                </div>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '9px 18px',
                    borderRadius: 9999,
                    backgroundColor: t.crimsonBg,
                    border: `1.5px solid ${t.crimson}`,
                    fontFamily: FONT_MONO,
                    fontSize: 14,
                    fontWeight: 700,
                    color: t.crimson,
                  }}
                >
                  <CheckCircle2 size={16} strokeWidth={1.75} />
                  <span>{PROMO_COPY.postRoles.verifiedBadge}</span>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: isVertical ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)',
                  gap: 14,
                }}
              >
                {PROMO_COPY.postRoles.roles.map((role, idx) => (
                  <div
                    key={role.id}
                    style={{
                      padding: '18px 20px',
                      borderRadius: 16,
                      backgroundColor: idx === 0 ? t.accentBg : t.elevated,
                      border: `1.5px solid ${idx === 0 ? t.accent : t.border}`,
                    }}
                  >
                    <div style={{ fontFamily: FONT_DISPLAY, fontSize: 20, fontWeight: 800, color: t.fg }}>
                      {role.name}
                    </div>
                    <div
                      className="tabular-nums"
                      style={{
                        fontFamily: FONT_MONO,
                        fontSize: 14,
                        fontWeight: 700,
                        color: idx === 0 ? t.accent : t.crimson,
                        marginTop: 4,
                      }}
                    >
                      {role.slots} open slots
                    </div>
                  </div>
                ))}
              </div>

              <GlassCard
                globalFrame={globalFrame}
                theme="light"
                accent="crimson"
                padding={isVertical ? '20px 24px' : '22px 26px'}
                style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span style={{ fontFamily: FONT_DISPLAY, fontSize: 21, fontWeight: 800, color: t.fg }}>
                    Frontend Dev · Required Skills Published
                  </span>
                  <span style={{ fontFamily: FONT_MONO, fontSize: 13, fontWeight: 700, color: t.crimson }}>
                    41+ CAMPUSES LIVE
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                  {PROMO_COPY.postRoles.requiredSkills.map((sk) => (
                    <div
                      key={sk}
                      style={{
                        padding: '11px 14px',
                        borderRadius: 10,
                        backgroundColor: t.surface,
                        border: `1px solid ${t.borderStrong}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <span style={{ fontFamily: FONT_SANS, fontSize: 16, fontWeight: 700, color: t.fg }}>
                        {sk}
                      </span>
                      <span style={{ fontFamily: FONT_MONO, fontSize: 12, fontWeight: 700, color: t.crimson }}>
                        REQ
                      </span>
                    </div>
                  ))}
                </div>
              </GlassCard>
            </div>
          </BrowserMockup>
        </AbsoluteFill>
      </CameraRig>

      {frame >= 366 && (
        <ArpeggioWipe
          localFrame={frame - 366}
          duration={18}
          theme="light"
          accent="crimson"
        />
      )}
    </SceneShell>
  );
};
