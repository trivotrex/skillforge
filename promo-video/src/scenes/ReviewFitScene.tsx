import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { Award, CheckCircle2, ExternalLink } from 'lucide-react';
import { BrowserMockup, getBrowserStageMetrics } from '../components/BrowserMockup';
import { GlassCard } from '../components/GlassCard';
import { SceneShell } from '../components/SceneShell';
import { SkillMatchGauge } from '../components/SkillMatchGauge';
import {
  CameraRig,
  FlashStinger,
  MacroLensCutaway,
  SplitTriptych,
} from '../components/interstitials';
import { PROMO_COPY, THEME_PALETTES } from '../data/promoContent';
import { FONT_DISPLAY, FONT_MONO, FONT_SANS } from '../lib/fonts';
import {
  ECLIPSE_EASE,
  FAST_TO_GLIDE,
  JAZZ_SPRING,
  jazzSpring,
  nonLinearInterpolate,
} from '../lib/motion';
import {
  ECLIPSE_DURATION_FRAMES,
  arpeggioDelay,
  syncopatedHit,
} from '../lib/rhythm';

interface SceneProps {
  globalFrame: number;
  isVertical: boolean;
}

/**
 * Act 2 Feature 3 (Bars 16–20 | Frames 1512..1920 | Warm Charcoal Dark):
 * - 0..108: Forge Eclipse reveal (0..39 pixel-locked) + Establish Wide using shared SkillMatchGauge
 * - 108..198: Macro Cutaway using the exact same segmented 24-tick SkillMatchGauge ratcheting 42% -> 96%
 * - 198..282: SplitTriptych richly packed with 96% readout + stacked proof-of-work cards
 * - 282..390 (f1800): Payoff Wide keeping `Verified .ac.id Student` visible + segmented 96% SkillMatchGauge
 * - 390..408: 18f FlashStinger "96% FIT."
 */
export const ReviewFitScene: React.FC<SceneProps> = ({
  globalFrame,
  isVertical,
}) => {
  const frame = useCurrentFrame(); // 0..408 (global 1512..1920)
  const t = THEME_PALETTES.dark;
  const glint = syncopatedHit(globalFrame);
  const metrics = getBrowserStageMetrics(isVertical);

  // Sub-shot 1: 0..108 — Forge Eclipse Reveal + Establish Wide
  if (frame < 108) {
    const sunSpin =
      frame <= ECLIPSE_DURATION_FRAMES
        ? nonLinearInterpolate(frame, [0, ECLIPSE_DURATION_FRAMES], [180, 360], FAST_TO_GLIDE)
        : 0;

    const postEclipseDolly =
      frame <= ECLIPSE_DURATION_FRAMES + 2
        ? 1
        : nonLinearInterpolate(frame, [ECLIPSE_DURATION_FRAMES + 2, 108], [1, 1.035], ECLIPSE_EASE);

    const ringPct = nonLinearInterpolate(frame, [32, 102], [0, 42], FAST_TO_GLIDE);

    return (
      <SceneShell
        globalFrame={globalFrame}
        isVertical={isVertical}
        theme="dark"
        eyebrow={PROMO_COPY.reviewFit.eyebrow}
        headline={PROMO_COPY.reviewFit.headline}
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
          <div style={{ transform: postEclipseDolly !== 1 ? `scale(${postEclipseDolly})` : undefined }}>
            <BrowserMockup
              globalFrame={globalFrame}
              theme="dark"
              url={PROMO_COPY.reviewFit.url}
              width={metrics.width}
              height={metrics.height}
              accent="crimson"
              showThemeToggle={true}
              themeToggleSpinDeg={sunSpin}
            >
              <div
                style={{
                  padding: isVertical ? '26px 26px' : '34px 44px',
                  height: '100%',
                  display: 'grid',
                  gridTemplateColumns: isVertical ? '1fr' : '1.05fr 1fr',
                  gap: isVertical ? 18 : 30,
                  alignItems: 'stretch',
                }}
              >
                <GlassCard
                  globalFrame={globalFrame}
                  theme="dark"
                  accent="coral"
                  padding={isVertical ? 22 : 32}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: isVertical ? 14 : 20,
                  }}
                >
                  <div className="flex items-center gap-4">
                    <div
                      style={{
                        width: isVertical ? 58 : 68,
                        height: isVertical ? 58 : 68,
                        borderRadius: 16,
                        backgroundColor: t.accent,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: FONT_DISPLAY,
                        fontSize: isVertical ? 22 : 26,
                        fontWeight: 900,
                        color: '#ffffff',
                        flexShrink: 0,
                      }}
                    >
                      {PROMO_COPY.reviewFit.applicantInitials}
                    </div>
                    <div>
                      <div style={{ fontFamily: FONT_DISPLAY, fontSize: isVertical ? 26 : 28, fontWeight: 900, color: t.fg }}>
                        {PROMO_COPY.reviewFit.applicantName}
                      </div>
                      <div style={{ fontFamily: FONT_SANS, fontSize: 15, color: t.muted, marginTop: 2 }}>
                        {PROMO_COPY.reviewFit.applicantSub}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'inline-flex',
                      alignSelf: 'flex-start',
                      padding: '7px 14px',
                      borderRadius: 9999,
                      backgroundColor: t.crimsonBg,
                      border: `1px solid ${t.borderCrimson}`,
                      fontFamily: FONT_MONO,
                      fontSize: 13,
                      fontWeight: 700,
                      color: t.crimson,
                    }}
                  >
                    {PROMO_COPY.reviewFit.universityBadge}
                  </div>

                  <div className="flex flex-col gap-2.5">
                    {PROMO_COPY.reviewFit.proofItems.map((item) => (
                      <div
                        key={item}
                        style={{
                          padding: isVertical ? '12px 16px' : '14px 18px',
                          borderRadius: 14,
                          backgroundColor: t.inset,
                          border: `1px solid ${t.border}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <Award size={16} strokeWidth={1.75} color={t.accent} />
                          <span style={{ fontFamily: FONT_MONO, fontSize: 14, fontWeight: 700, color: t.fg }}>
                            {item}
                          </span>
                        </div>
                        <ExternalLink size={15} strokeWidth={1.75} color={t.muted} />
                      </div>
                    ))}
                  </div>
                </GlassCard>

                <GlassCard
                  globalFrame={globalFrame}
                  theme="dark"
                  accent="crimson"
                  padding={isVertical ? 22 : 32}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    textAlign: 'center',
                    gap: isVertical ? 12 : 18,
                  }}
                >
                  <div style={{ fontFamily: FONT_MONO, fontSize: 13, fontWeight: 700, letterSpacing: '0.1em', color: t.accent }}>
                    SKILL COMPATIBILITY
                  </div>

                  <SkillMatchGauge
                    theme="dark"
                    pct={ringPct}
                    size="wide"
                    isVertical={isVertical}
                    subtitle="MATCH"
                    gradientId="skillDialEstablish"
                  />

                  <div className="flex flex-wrap justify-center gap-2">
                    {PROMO_COPY.reviewFit.matchedSkills.map((sk) => (
                      <div
                        key={sk}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '7px 13px',
                          borderRadius: 10,
                          backgroundColor: t.inset,
                          border: `1px solid ${t.border}`,
                          fontFamily: FONT_SANS,
                          fontSize: 14,
                          fontWeight: 700,
                          color: t.muted,
                        }}
                      >
                        <CheckCircle2 size={14} strokeWidth={1.75} color={t.muted} />
                        <span>{sk}</span>
                      </div>
                    ))}
                  </div>
                </GlassCard>
              </div>
            </BrowserMockup>
          </div>
        </AbsoluteFill>
      </SceneShell>
    );
  }

  // Sub-shot 2: 108..198 — Macro Cutaway with shared SkillMatchGauge
  if (frame < 198) {
    const local = frame - 108;
    let ringPct = 42;
    if (local < 22) {
      ringPct = nonLinearInterpolate(local, [0, 14], [42, 78], FAST_TO_GLIDE);
    } else if (local < 44) {
      ringPct = nonLinearInterpolate(local, [22, 40], [78, 96], FAST_TO_GLIDE);
    } else {
      ringPct = 96;
    }

    return (
      <MacroLensCutaway
        theme="dark"
        isVertical={isVertical}
        accent="crimson"
        tag={PROMO_COPY.reviewFit.macroTag}
        duration={90}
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
            padding: isVertical ? '34px 32px' : '40px 56px',
            borderRadius: 30,
            backgroundColor: t.surface,
            border: `1.5px solid ${t.borderStrong}`,
            boxShadow: `0 32px 72px -18px ${t.shadow}`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 22,
            width: isVertical ? 840 : 880,
          }}
        >
          <div style={{ fontFamily: FONT_MONO, fontSize: 15, fontWeight: 700, letterSpacing: '0.12em', color: t.crimson }}>
            AUTOMATED SKILL COMPATIBILITY
          </div>

          <SkillMatchGauge
            theme="dark"
            pct={ringPct}
            size="macro"
            isVertical={isVertical}
            subtitle="VERIFIED FIT"
            gradientId="skillDialMacro"
          />

          <div className="flex flex-wrap justify-center gap-3">
            {PROMO_COPY.reviewFit.matchedSkills.map((sk, idx) => {
              const hitFrame = 32 + arpeggioDelay(idx, 6);
              const lit = local >= hitFrame;
              const sp = jazzSpring(local, hitFrame, JAZZ_SPRING);
              return (
                <div
                  key={sk}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 18px',
                    borderRadius: 12,
                    backgroundColor: lit ? t.crimsonBg : t.inset,
                    border: `1.5px solid ${lit ? t.crimson : t.border}`,
                    fontFamily: FONT_SANS,
                    fontSize: 18,
                    fontWeight: 700,
                    color: lit ? t.fg : t.muted,
                    transform: `translateY(${lit ? interpolate(sp, [0, 1], [10, 0]) : 10}px)`,
                  }}
                >
                  <CheckCircle2 size={16} strokeWidth={1.75} color={lit ? t.crimson : t.muted} />
                  <span>{sk}</span>
                </div>
              );
            })}
          </div>
        </div>
      </MacroLensCutaway>
    );
  }

  // Sub-shot 3: 198..282 — SplitTriptych densely filled for 9:16
  if (frame < 282) {
    return (
      <SplitTriptych
        theme="dark"
        isVertical={isVertical}
        accent="crimson"
        duration={84}
        localFrame={frame - 198}
        stripItems={PROMO_COPY.reviewFit.portfolioArtifacts}
        stripLabel="PROOF OF WORK"
        bottomMarquee={PROMO_COPY.reviewFit.bottomMarquee}
      >
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: isVertical ? 22 : 20, maxWidth: 900 }}>
          <div className="tabular-nums" style={{ fontFamily: FONT_MONO, fontSize: isVertical ? 96 : 112, fontWeight: 700, color: t.crimson, lineHeight: 0.92 }}>
            96%
          </div>
          <div style={{ fontFamily: FONT_DISPLAY, fontSize: isVertical ? 56 : 64, fontWeight: 900, lineHeight: 0.98, letterSpacing: '-0.035em', color: t.fg }}>
            {PROMO_COPY.reviewFit.triptychHeadline}
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isVertical ? '1fr' : 'repeat(2, 1fr)',
              gap: 12,
              paddingTop: 4,
            }}
          >
            {PROMO_COPY.reviewFit.portfolioArtifacts.slice(0, isVertical ? 3 : 2).map((item) => (
              <div
                key={item}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '16px 20px',
                  borderRadius: 14,
                  backgroundColor: t.surface,
                  border: `1px solid ${t.borderStrong}`,
                  fontFamily: FONT_MONO,
                  fontSize: 15,
                  fontWeight: 700,
                  color: t.fg,
                }}
              >
                <div className="flex items-center gap-3">
                  <Award size={17} strokeWidth={1.75} color={t.accent} />
                  <span>{item}</span>
                </div>
                <span style={{ fontSize: 12, color: t.crimson }}>VERIFIED</span>
              </div>
            ))}
          </div>
        </div>
      </SplitTriptych>
    );
  }

  // Sub-shot 5: 390..408 — 18f FlashStinger "96% FIT."
  if (frame >= 390) {
    return (
      <FlashStinger
        localFrame={frame - 390}
        duration={18}
        invertFrames={6}
        text={PROMO_COPY.reviewFit.stinger}
        eyebrow={PROMO_COPY.reviewFit.stingerEyebrow}
        theme="dark"
        accent="crimson"
        isVertical={isVertical}
      />
    );
  }

  // Sub-shot 4: 282..390 (covers f1800) — Payoff Wide keeping Verified .ac.id Student + shared 96% SkillMatchGauge!
  return (
    <SceneShell
      globalFrame={globalFrame}
      isVertical={isVertical}
      theme="dark"
      eyebrow={PROMO_COPY.reviewFit.eyebrow}
      headline={PROMO_COPY.reviewFit.headline}
      accent="crimson"
    >
      <CameraRig
        shotFrame={frame - 282}
        duration={108}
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
            theme="dark"
            url={PROMO_COPY.reviewFit.url}
            width={metrics.width}
            height={metrics.height}
            accent="crimson"
          >
            <div
              style={{
                padding: isVertical ? '26px 26px' : '34px 44px',
                height: '100%',
                display: 'grid',
                gridTemplateColumns: isVertical ? '1fr' : '1.05fr 1fr',
                gap: isVertical ? 18 : 30,
              }}
            >
              <GlassCard
                globalFrame={globalFrame}
                theme="dark"
                accent="coral"
                padding={isVertical ? 22 : 32}
                style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: isVertical ? 14 : 18 }}
              >
                <div className="flex items-center gap-4">
                  <div
                    style={{
                      width: isVertical ? 58 : 64,
                      height: isVertical ? 58 : 64,
                      borderRadius: 16,
                      backgroundColor: t.accent,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: FONT_DISPLAY,
                      fontSize: isVertical ? 22 : 24,
                      fontWeight: 900,
                      color: '#ffffff',
                    }}
                  >
                    {PROMO_COPY.reviewFit.applicantInitials}
                  </div>
                  <div>
                    <div style={{ fontFamily: FONT_DISPLAY, fontSize: isVertical ? 26 : 28, fontWeight: 900, color: t.fg }}>
                      {PROMO_COPY.reviewFit.applicantName}
                    </div>
                    <div style={{ fontFamily: FONT_SANS, fontSize: 15, color: t.muted, marginTop: 2 }}>
                      {PROMO_COPY.reviewFit.applicantSub}
                    </div>
                  </div>
                </div>

                {/* Verified .ac.id Student badge preserved cleanly on Payoff! */}
                <div
                  style={{
                    display: 'inline-flex',
                    alignSelf: 'flex-start',
                    padding: '7px 14px',
                    borderRadius: 9999,
                    backgroundColor: t.crimsonBg,
                    border: `1px solid ${t.borderCrimson}`,
                    fontFamily: FONT_MONO,
                    fontSize: 13,
                    fontWeight: 700,
                    color: t.crimson,
                  }}
                >
                  {PROMO_COPY.reviewFit.universityBadge}
                </div>

                <div className="flex flex-col gap-2.5">
                  {PROMO_COPY.reviewFit.proofItems.map((item) => (
                    <div
                      key={item}
                      style={{
                        padding: isVertical ? '12px 16px' : '14px 18px',
                        borderRadius: 14,
                        backgroundColor: t.inset,
                        border: `1px solid ${t.border}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <Award size={16} strokeWidth={1.75} color={t.accent} />
                        <span style={{ fontFamily: FONT_MONO, fontSize: 14, fontWeight: 700, color: t.fg }}>
                          {item}
                        </span>
                      </div>
                      <ExternalLink size={15} strokeWidth={1.75} color={t.muted} />
                    </div>
                  ))}
                </div>
              </GlassCard>

              <GlassCard
                globalFrame={globalFrame}
                theme="dark"
                accent="crimson"
                padding={isVertical ? 22 : 32}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  textAlign: 'center',
                  gap: isVertical ? 12 : 16,
                }}
              >
                <div style={{ fontFamily: FONT_MONO, fontSize: 13, fontWeight: 700, letterSpacing: '0.1em', color: t.crimson }}>
                  SKILL COMPATIBILITY
                </div>

                <SkillMatchGauge
                  theme="dark"
                  pct={96}
                  size="wide"
                  isVertical={isVertical}
                  subtitle="MATCH"
                  gradientId="skillDialPayoff"
                />

                <div className="flex flex-wrap justify-center gap-2">
                  {PROMO_COPY.reviewFit.matchedSkills.map((sk) => (
                    <span
                      key={sk}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '7px 13px',
                        borderRadius: 10,
                        backgroundColor: t.crimsonBg,
                        border: `1px solid rgba(${t.crimsonRgb}, ${0.42 + glint * 0.3})`,
                        fontFamily: FONT_SANS,
                        fontSize: 14,
                        fontWeight: 700,
                        color: t.fg,
                      }}
                    >
                      <CheckCircle2 size={14} strokeWidth={1.75} color={t.crimson} />
                      <span>{sk}</span>
                    </span>
                  ))}
                </div>
              </GlassCard>
            </div>
          </BrowserMockup>
        </AbsoluteFill>
      </CameraRig>
    </SceneShell>
  );
};
