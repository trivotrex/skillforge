import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { BadgeCheck, Globe, Search } from 'lucide-react';
import { AnimatedCursor } from '../components/AnimatedCursor';
import { BrowserMockup, getBrowserStageMetrics } from '../components/BrowserMockup';
import { GlassCard } from '../components/GlassCard';
import { SceneShell } from '../components/SceneShell';
import {
  CameraRig,
  MacroLensCutaway,
  SplitTriptych,
} from '../components/interstitials';
import { PROMO_COPY, THEME_PALETTES } from '../data/promoContent';
import { FONT_DISPLAY, FONT_MONO, FONT_SANS } from '../lib/fonts';
import {
  ECLIPSE_EASE,
  FAST_TO_GLIDE,
  GLIDE_IN_OUT,
  JAZZ_SPRING,
  camera3DTransform,
  jazzSpring,
  nonLinearInterpolate,
} from '../lib/motion';
import {
  ECLIPSE_DURATION_FRAMES,
  ECLIPSE_TRIGGER_FRAME,
  SCENE_TIMINGS,
  syncopatedHit,
} from '../lib/rhythm';

interface SceneProps {
  globalFrame: number;
  isVertical: boolean;
}

/**
 * Act 2 Feature 2 (Bars 12–16 | Frames 1152..1551 | Light -> Forge Eclipse):
 * - 0..96: Shows same-campus UI students while `?scope=campus` is selected; swaps to multi-campus once Cross-Campus is clicked!
 * - 96..192: Clean Macro Cutaway (zero ghost text; cursor offset cleanly to bottom-right edge of pill)
 * - 192..288: SplitTriptych densely filled for 9:16
 * - 288..399 (global 1440..1551): Pixel-aligned completed 2x3 (vertical) / 2x2 (landscape) grid -> Moon click at 360 (global 1512) -> Forge Eclipse!
 */
export const FilterTalentScene: React.FC<SceneProps> = ({
  globalFrame,
  isVertical,
}) => {
  const frame = useCurrentFrame(); // 0..399
  const t = THEME_PALETTES.light;
  const glint = syncopatedHit(globalFrame);
  const metrics = getBrowserStageMetrics(isVertical);

  // Sub-shot 1: 0..96 — Establish Wide with authentic campus-scope data switching
  if (frame < 96) {
    const scopeClick = 48;
    const isNational = frame >= scopeClick;
    const activeList = isNational
      ? PROMO_COPY.filterTalent.talents
      : PROMO_COPY.filterTalent.sameCampusTalents;
    const visibleCards = activeList.slice(0, isVertical ? 6 : 4);

    const p = nonLinearInterpolate(frame, [10, scopeClick], [0, 1], FAST_TO_GLIDE);
    // Offset cursor to bottom-right edge of [Cross-Campus Indonesia] pill
    const scopeTarget = isVertical ? { x: 468, y: 120 } : { x: 458, y: 118 };

    return (
      <SceneShell
        globalFrame={globalFrame}
        isVertical={isVertical}
        theme="light"
        eyebrow={PROMO_COPY.filterTalent.eyebrow}
        headline={PROMO_COPY.filterTalent.headline}
        accent="crimson"
      >
        <CameraRig
          shotFrame={frame}
          duration={96}
          dollyFrom={0.99}
          dollyTo={1.04}
          enterWhip="right"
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
            <div style={{ transform: camera3DTransform({ perspective: 1400, rx: 3, ry: 5 }) }}>
              <BrowserMockup
                globalFrame={globalFrame}
                theme="light"
                url={
                  isNational
                    ? 'skillforge.my.id/talent?scope=indonesia'
                    : 'skillforge.my.id/talent?scope=campus'
                }
                width={metrics.width}
                height={metrics.height}
                accent="crimson"
                overlayCursor={
                  <AnimatedCursor
                    frame={frame}
                    theme="light"
                    x={interpolate(p, [0, 1], [metrics.width * 0.62, scopeTarget.x])}
                    y={interpolate(p, [0, 1], [metrics.height * 0.68, scopeTarget.y])}
                    clickFrames={[scopeClick]}
                    rippleColor={t.accent}
                  />
                }
              >
                <div
                  style={{
                    padding: isVertical ? '22px 24px' : '26px 40px',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: isVertical ? 16 : 18,
                  }}
                >
                  {/* Crisp Non-Wrapping Filter Bar */}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: isVertical ? 'column' : 'row',
                      alignItems: isVertical ? 'stretch' : 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <div className="flex items-center gap-2.5" style={{ flexWrap: 'nowrap' }}>
                      {PROMO_COPY.filterTalent.scopePills.map((pill, idx) => {
                        const active = idx === 1 ? isNational : !isNational;
                        return (
                          <div
                            key={pill}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 8,
                              padding: '9px 16px',
                              borderRadius: 9999,
                              backgroundColor: active ? t.accentBg : t.inset,
                              border: `1.5px solid ${active ? t.accent : t.border}`,
                              fontFamily: FONT_SANS,
                              fontSize: 15,
                              fontWeight: 700,
                              color: active ? t.accent : t.muted,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <Globe size={15} strokeWidth={1.75} />
                            <span>{pill}</span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2.5" style={{ flexWrap: 'nowrap' }}>
                      <Search size={15} strokeWidth={1.75} color={t.muted} />
                      {PROMO_COPY.filterTalent.skillFilters.map((sk) => (
                        <div
                          key={sk}
                          style={{
                            padding: '8px 15px',
                            borderRadius: 9999,
                            backgroundColor: t.inset,
                            border: `1px solid ${t.border}`,
                            fontFamily: FONT_MONO,
                            fontSize: 13,
                            fontWeight: 700,
                            color: t.muted,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {sk}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Tight 2x3 grid on 9:16 (6 students) / 2x2 on 16:9 (4 students) */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(2, 1fr)',
                      gap: isVertical ? 14 : 18,
                      flex: 1,
                    }}
                  >
                    {visibleCards.map((talent) => (
                      <div
                        key={talent.id}
                        style={{
                          padding: isVertical ? '16px 18px' : '20px 24px',
                          borderRadius: 16,
                          backgroundColor: t.elevated,
                          border: `1px solid ${t.borderStrong}`,
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: 10,
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            style={{
                              width: 42,
                              height: 42,
                              borderRadius: 12,
                              backgroundColor: t.accent,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontFamily: FONT_DISPLAY,
                              fontSize: 15,
                              fontWeight: 900,
                              color: t.onSolid,
                              flexShrink: 0,
                            }}
                          >
                            {talent.initials}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontFamily: FONT_DISPLAY, fontSize: 19, fontWeight: 800, color: t.fg, lineHeight: 1.15 }}>
                              {talent.name}
                            </div>
                            <div style={{ fontFamily: FONT_SANS, fontSize: 13, color: t.muted }}>
                              {talent.university} · {talent.major}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {talent.skills.map((sk) => (
                            <span
                              key={sk}
                              style={{
                                padding: '4px 10px',
                                borderRadius: 8,
                                backgroundColor: t.surface,
                                border: `1px solid ${t.border}`,
                                fontFamily: FONT_SANS,
                                fontSize: 12,
                                fontWeight: 700,
                                color: t.fg,
                              }}
                            >
                              {sk}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </BrowserMockup>
            </div>
          </AbsoluteFill>
        </CameraRig>
      </SceneShell>
    );
  }

  // Sub-shot 2: 96..192 — Macro Cutaway: Scope Toggle + Verified Crimson Stamps
  if (frame < 192) {
    const local = frame - 96;
    const isNational = local >= 22;
    const activeSkills = [local >= 38, local >= 50].filter(Boolean).length;
    const macroW = isVertical ? 880 : 1040;
    const displayedTalents = (
      isNational ? PROMO_COPY.filterTalent.talents : PROMO_COPY.filterTalent.sameCampusTalents
    ).slice(0, 2);

    // Cursor lands cleanly on bottom-right edge of [Cross-Campus Indonesia] pill
    const cursorPos = isVertical ? { x: 525, y: 82 } : { x: 556, y: 92 };

    return (
      <MacroLensCutaway
        theme="light"
        isVertical={isVertical}
        accent="crimson"
        tag={PROMO_COPY.filterTalent.macroTag}
        duration={96}
        localFrame={local}
        dollyFrom={0.98}
        dollyTo={1.06}
        rx={5}
        ry={7}
        rzFrom={1.8}
        rzTo={-0.5}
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
            gap: 24,
          }}
        >
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3" style={{ flexWrap: 'nowrap' }}>
              {PROMO_COPY.filterTalent.scopePills.map((pill, idx) => {
                const active = idx === 1 ? isNational : !isNational;
                return (
                  <div
                    key={pill}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '13px 22px',
                      borderRadius: 9999,
                      backgroundColor: active ? t.accent : t.inset,
                      border: `1.5px solid ${active ? t.accent : t.borderStrong}`,
                      fontFamily: FONT_SANS,
                      fontSize: isVertical ? 19 : 21,
                      fontWeight: 800,
                      color: active ? t.onSolid : t.muted,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <Globe size={17} strokeWidth={1.75} />
                    <span>{pill}</span>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5">
              {PROMO_COPY.filterTalent.skillFilters.map((sk, idx) => {
                const lit = activeSkills > idx;
                return (
                  <div
                    key={sk}
                    style={{
                      padding: '11px 18px',
                      borderRadius: 9999,
                      backgroundColor: lit ? t.crimsonBg : t.inset,
                      border: `1.5px solid ${lit ? t.crimson : t.borderStrong}`,
                      fontFamily: FONT_MONO,
                      fontSize: 15,
                      fontWeight: 700,
                      color: lit ? t.crimson : t.muted,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {sk}
                  </div>
                );
              })}
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isVertical ? '1fr' : 'repeat(2, 1fr)',
              gap: 18,
            }}
          >
            {displayedTalents.map((talent, idx) => {
              const stampFrame = 56 + idx * 12;
              const stamped = local >= stampFrame;
              const stampSp = jazzSpring(local, stampFrame, JAZZ_SPRING);

              return (
                <div
                  key={talent.id}
                  style={{
                    padding: '24px',
                    borderRadius: 20,
                    backgroundColor: t.elevated,
                    border: `1.5px solid ${stamped ? t.crimson : t.borderStrong}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 14,
                  }}
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      style={{
                        width: 50,
                        height: 50,
                        borderRadius: 14,
                        backgroundColor: t.accent,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: FONT_DISPLAY,
                        fontSize: 19,
                        fontWeight: 900,
                        color: t.onSolid,
                      }}
                    >
                      {talent.initials}
                    </div>
                    <div>
                      <div style={{ fontFamily: FONT_DISPLAY, fontSize: 23, fontWeight: 900, color: t.fg }}>
                        {talent.name}
                      </div>
                      <div style={{ fontFamily: FONT_SANS, fontSize: 15, color: t.muted }}>
                        {talent.university} · {talent.major}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'inline-flex',
                      alignSelf: 'flex-start',
                      alignItems: 'center',
                      gap: 8,
                      padding: '9px 16px',
                      borderRadius: 9999,
                      backgroundColor: t.crimson,
                      color: '#ffffff',
                      fontFamily: FONT_MONO,
                      fontSize: 13,
                      fontWeight: 700,
                      transform: `scale(${
                        stamped ? interpolate(stampSp, [0, 0.5, 1], [1.24, 0.96, 1]) : 0.7
                      })`,
                      opacity: stamped ? interpolate(stampSp, [0, 0.25, 1], [0, 1, 1]) : 0,
                    }}
                  >
                    <BadgeCheck size={16} strokeWidth={2} />
                    <span>VERIFIED .AC.ID</span>
                  </div>
                </div>
              );
            })}
          </div>

          <AnimatedCursor
            frame={local}
            theme="light"
            x={cursorPos.x}
            y={cursorPos.y}
            clickFrames={[22, 38, 50]}
            rippleColor={t.crimson}
          />
        </div>
      </MacroLensCutaway>
    );
  }

  // Sub-shot 3: 192..288 — SplitTriptych densely stacked for 9:16
  if (frame < 288) {
    return (
      <SplitTriptych
        theme="light"
        isVertical={isVertical}
        accent="crimson"
        duration={96}
        localFrame={frame - 192}
        stripItems={PROMO_COPY.filterTalent.universities}
        stripLabel="VERIFIED CAMPUSES"
        bottomMarquee={PROMO_COPY.filterTalent.bottomMarquee}
      >
        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: isVertical ? 22 : 20,
            maxWidth: 900,
          }}
        >
          <div
            className="tabular-nums"
            style={{
              fontFamily: FONT_MONO,
              fontSize: isVertical ? 44 : 48,
              fontWeight: 700,
              color: t.crimson,
              letterSpacing: '-0.02em',
            }}
          >
            {PROMO_COPY.filterTalent.triptychStat}
          </div>
          <div
            style={{
              fontFamily: FONT_DISPLAY,
              fontSize: isVertical ? 60 : 72,
              fontWeight: 900,
              lineHeight: 0.96,
              letterSpacing: '-0.04em',
              color: t.fg,
            }}
          >
            {PROMO_COPY.filterTalent.triptychHeadline}
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isVertical ? '1fr' : 'repeat(2, 1fr)',
              gap: 12,
              paddingTop: 4,
            }}
          >
            {PROMO_COPY.filterTalent.talents.slice(0, isVertical ? 3 : 2).map((talent) => (
              <GlassCard
                key={talent.id}
                globalFrame={globalFrame}
                theme="light"
                accent="crimson"
                padding="16px 20px"
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
              >
                <div className="flex items-center gap-3">
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      backgroundColor: t.accent,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: FONT_DISPLAY,
                      fontSize: 14,
                      fontWeight: 900,
                      color: t.onSolid,
                    }}
                  >
                    {talent.initials}
                  </div>
                  <div>
                    <div style={{ fontFamily: FONT_DISPLAY, fontSize: 19, fontWeight: 800, color: t.fg }}>
                      {talent.name}
                    </div>
                    <div style={{ fontFamily: FONT_SANS, fontSize: 13, color: t.muted }}>
                      {talent.university}
                    </div>
                  </div>
                </div>
                <span style={{ fontFamily: FONT_MONO, fontSize: 12, fontWeight: 700, color: t.crimson }}>
                  VERIFIED
                </span>
              </GlassCard>
            ))}
          </div>
        </div>
      </SplitTriptych>
    );
  }

  // Sub-shot 4: 288..399 (global 1440..1551) — Pixel-Aligned Completed Grid + Forge Eclipse Toggle
  const localEclipseClick = ECLIPSE_TRIGGER_FRAME - SCENE_TIMINGS.filterTalent.from; // 360
  const cursorGlideStart = 314;

  const settleScale =
    frame < 304
      ? nonLinearInterpolate(frame, [288, 304], [0.975, 1], FAST_TO_GLIDE)
      : 1;

  const toggleSpin =
    frame >= localEclipseClick
      ? nonLinearInterpolate(
          frame,
          [localEclipseClick, localEclipseClick + ECLIPSE_DURATION_FRAMES],
          [0, 360],
          ECLIPSE_EASE
        )
      : 0;
  const toggleScale =
    frame >= localEclipseClick
      ? interpolate(
          nonLinearInterpolate(
            frame,
            [localEclipseClick, localEclipseClick + 16],
            [0, 1],
            ECLIPSE_EASE
          ),
          [0, 0.5, 1],
          [1, 1.18, 1]
        )
      : 1;

  const startX = isVertical ? 468 : 1190;
  const startY = isVertical ? 120 : 102;
  const pGlide = nonLinearInterpolate(
    frame,
    [cursorGlideStart, localEclipseClick],
    [0, 1],
    GLIDE_IN_OUT
  );
  const cursorX =
    frame < cursorGlideStart
      ? startX
      : interpolate(pGlide, [0, 1], [startX, metrics.toggleLocalX + 4]);
  const cursorY =
    frame < cursorGlideStart
      ? startY
      : interpolate(pGlide, [0, 1], [startY, metrics.toggleLocalY + 5]);

  const payoffCards = PROMO_COPY.filterTalent.talents.slice(0, isVertical ? 6 : 4);

  return (
    <SceneShell
      globalFrame={globalFrame}
      isVertical={isVertical}
      theme="light"
      eyebrow={PROMO_COPY.filterTalent.eyebrow}
      headline={PROMO_COPY.filterTalent.headline}
      accent="crimson"
    >
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          paddingTop: metrics.paddingTop,
          paddingBottom: metrics.paddingBottom,
        }}
      >
        <div style={{ transform: settleScale !== 1 ? `scale(${settleScale})` : undefined }}>
          <BrowserMockup
            globalFrame={globalFrame}
            theme="light"
            url="skillforge.my.id/talent?scope=indonesia"
            width={metrics.width}
            height={metrics.height}
            accent="crimson"
            showThemeToggle={true}
            themeToggleSpinDeg={toggleSpin}
            themeToggleScale={toggleScale}
            overlayCursor={
              <AnimatedCursor
                frame={frame}
                theme="light"
                x={cursorX}
                y={cursorY}
                clickFrames={[localEclipseClick]}
                rippleColor={t.accent}
              />
            }
          >
            <div
              style={{
                padding: isVertical ? '22px 24px' : '26px 40px',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                gap: isVertical ? 16 : 18,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexDirection: isVertical ? 'column' : 'row',
                  alignItems: isVertical ? 'stretch' : 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div className="flex items-center gap-2.5" style={{ flexWrap: 'nowrap' }}>
                  {PROMO_COPY.filterTalent.scopePills.map((pill, idx) => {
                    const active = idx === 1;
                    return (
                      <div
                        key={pill}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '9px 16px',
                          borderRadius: 9999,
                          backgroundColor: active ? t.accentBg : t.inset,
                          border: `1.5px solid ${active ? t.accent : t.border}`,
                          fontFamily: FONT_SANS,
                          fontSize: 15,
                          fontWeight: 700,
                          color: active ? t.accent : t.muted,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <Globe size={15} strokeWidth={1.75} color={active ? t.accent : t.muted} />
                        <span>{pill}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2.5" style={{ flexWrap: 'nowrap' }}>
                  <Search size={15} strokeWidth={1.75} color={t.muted} />
                  {PROMO_COPY.filterTalent.skillFilters.map((sk) => (
                    <div
                      key={sk}
                      style={{
                        padding: '8px 15px',
                        borderRadius: 9999,
                        backgroundColor: t.crimsonBg,
                        border: `1.5px solid ${t.crimson}`,
                        fontFamily: FONT_MONO,
                        fontSize: 13,
                        fontWeight: 700,
                        color: t.crimson,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {sk}
                    </div>
                  ))}
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: isVertical ? 14 : 18,
                  flex: 1,
                }}
              >
                {payoffCards.map((talent) => (
                  <div
                    key={talent.id}
                    style={{
                      padding: isVertical ? '16px 18px' : '20px 24px',
                      borderRadius: 16,
                      backgroundColor: t.elevated,
                      border: `1.5px solid rgba(${t.crimsonRgb}, ${0.38 + glint * 0.3})`,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div
                          style={{
                            width: 42,
                            height: 42,
                            borderRadius: 12,
                            backgroundColor: t.accent,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontFamily: FONT_DISPLAY,
                            fontSize: 15,
                            fontWeight: 900,
                            color: t.onSolid,
                            flexShrink: 0,
                          }}
                        >
                          {talent.initials}
                        </div>
                        <div>
                          <div style={{ fontFamily: FONT_DISPLAY, fontSize: 19, fontWeight: 800, color: t.fg, lineHeight: 1.15 }}>
                            {talent.name}
                          </div>
                          <div style={{ fontFamily: FONT_SANS, fontSize: 13, color: t.muted }}>
                            {talent.university} · {talent.major}
                          </div>
                        </div>
                      </div>

                      {!isVertical && (
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '5px 11px',
                            borderRadius: 9999,
                            backgroundColor: t.crimsonBg,
                            border: `1px solid ${t.crimson}`,
                            fontFamily: FONT_MONO,
                            fontSize: 11,
                            fontWeight: 700,
                            color: t.crimson,
                          }}
                        >
                          <BadgeCheck size={13} strokeWidth={1.75} />
                          <span>Verified</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        {talent.skills.map((sk) => (
                          <span
                            key={sk}
                            style={{
                              padding: '4px 10px',
                              borderRadius: 8,
                              backgroundColor: t.surface,
                              border: `1px solid ${t.border}`,
                              fontFamily: FONT_SANS,
                              fontSize: 12,
                              fontWeight: 700,
                              color: t.fg,
                            }}
                          >
                            {sk}
                          </span>
                        ))}
                      </div>

                      {isVertical && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontFamily: FONT_MONO,
                            fontSize: 11,
                            fontWeight: 700,
                            color: t.crimson,
                          }}
                        >
                          <BadgeCheck size={13} strokeWidth={1.75} />
                          <span>Verified</span>
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </BrowserMockup>
        </div>
      </AbsoluteFill>
    </SceneShell>
  );
};
