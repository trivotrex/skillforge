import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { Check } from 'lucide-react';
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
 * Act 2 Feature 4 (Bars 20–24 | Frames 1920..2304 | Warm Charcoal Dark):
 * - 0..96: Establish Wide (5 tightly-fitted rows on 9:16, 3 on 16:9)
 * - 96..192: Macro Cutaway (cursor offset to bottom-right edge of stage badge — never covers ACCEPTED ✓)
 * - 192..288: SplitTriptych richly stacked on 9:16 + synced Kevin J. ACCEPTED
 * - 288..384 (f2220): Payoff Wide (synced Kevin J. ACCEPTED across both Triptych & Table) -> ArpeggioWipe (366..384)
 */
export const PipelineScene: React.FC<SceneProps> = ({
  globalFrame,
  isVertical,
}) => {
  const frame = useCurrentFrame(); // 0..384
  const t = THEME_PALETTES.dark;
  const glint = syncopatedHit(globalFrame);
  const metrics = getBrowserStageMetrics(isVertical);

  const visibleApplicants = PROMO_COPY.pipeline.applicants.slice(0, isVertical ? 5 : 3);

  // Sub-shot 1: 0..96 — Establish Wide
  if (frame < 96) {
    const applicantsNum = Math.round(nonLinearInterpolate(frame, [10, 56], [24, 142], FAST_TO_GLIDE));
    const divisionsNum = Math.round(nonLinearInterpolate(frame, [12, 46], [1, 6], FAST_TO_GLIDE));

    return (
      <SceneShell
        globalFrame={globalFrame}
        isVertical={isVertical}
        theme="dark"
        eyebrow={PROMO_COPY.pipeline.eyebrow}
        headline={PROMO_COPY.pipeline.headline}
        accent="crimson"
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
            <div style={{ transform: camera3DTransform({ perspective: 1400, rx: 3, ry: 4 }) }}>
              <BrowserMockup
                globalFrame={globalFrame}
                theme="dark"
                url={PROMO_COPY.pipeline.url}
                width={metrics.width}
                height={metrics.height}
                accent="crimson"
              >
                <div
                  style={{
                    padding: isVertical ? '22px 24px' : '30px 42px',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: isVertical ? 14 : 20,
                  }}
                >
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: isVertical ? 12 : 18 }}>
                    <div style={{ padding: isVertical ? '14px 14px' : '18px 24px', borderRadius: 16, backgroundColor: t.elevated, border: `1px solid ${t.border}` }}>
                      <div className="tabular-nums" style={{ fontFamily: FONT_DISPLAY, fontSize: isVertical ? 23 : 30, fontWeight: 900, color: t.fg }}>
                        {applicantsNum} Applicants
                      </div>
                    </div>
                    <div style={{ padding: isVertical ? '14px 14px' : '18px 24px', borderRadius: 16, backgroundColor: t.elevated, border: `1px solid ${t.borderAccent}` }}>
                      <div className="tabular-nums" style={{ fontFamily: FONT_DISPLAY, fontSize: isVertical ? 23 : 30, fontWeight: 900, color: t.accent }}>
                        {divisionsNum} Divisions
                      </div>
                    </div>
                    <div style={{ padding: isVertical ? '14px 14px' : '18px 24px', borderRadius: 16, backgroundColor: t.crimsonBg, border: `1px solid ${t.borderCrimson}` }}>
                      <div style={{ fontFamily: FONT_DISPLAY, fontSize: isVertical ? 23 : 30, fontWeight: 900, color: t.crimson }}>
                        {PROMO_COPY.pipeline.stats[2]}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col flex-1 justify-between" style={{ gap: isVertical ? 10 : 14 }}>
                    {visibleApplicants.map((app, idx) => {
                      const sp = jazzSpring(frame, 14 + idx * 8, JAZZ_SPRING);
                      return (
                        <div
                          key={app.id}
                          style={{
                            padding: isVertical ? '16px 18px' : '20px 28px',
                            borderRadius: 16,
                            backgroundColor: t.elevated,
                            border: `1px solid ${t.borderStrong}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 14,
                            flex: 1,
                            opacity: interpolate(sp, [0, 0.3, 1], [0, 1, 1]),
                            transform: `translateY(${interpolate(sp, [0, 1], [14, 0])}px)`,
                          }}
                        >
                          <div className="flex items-center gap-3.5">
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
                                color: '#ffffff',
                              }}
                            >
                              {app.initials}
                            </div>
                            <div>
                              <div style={{ fontFamily: FONT_DISPLAY, fontSize: isVertical ? 19 : 21, fontWeight: 800, color: t.fg }}>
                                {app.name}
                              </div>
                              <div style={{ fontFamily: FONT_SANS, fontSize: 13, color: t.muted }}>
                                {app.role}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="tabular-nums" style={{ fontFamily: FONT_MONO, fontSize: 14, fontWeight: 700, color: t.muted }}>
                              {app.match}%
                            </span>
                            <div
                              style={{
                                padding: '7px 14px',
                                borderRadius: 9999,
                                backgroundColor: t.accentBg,
                                border: `1px solid ${t.accent}`,
                                fontFamily: FONT_MONO,
                                fontSize: 12,
                                fontWeight: 700,
                                color: t.fg,
                              }}
                            >
                              {PROMO_COPY.pipeline.stages[0]}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </BrowserMockup>
            </div>
          </AbsoluteFill>
        </CameraRig>
      </SceneShell>
    );
  }

  // Sub-shot 2: 96..192 — Macro Cutaway: Cursor hits bottom-right corner so badge label & checkmark remain 100% legible
  if (frame < 192) {
    const local = frame - 96;
    const stageIdx = local >= 48 ? 2 : local >= 24 ? 1 : 0;
    const isAccepted = stageIdx === 2;
    const stageSnap = jazzSpring(local, stageIdx === 2 ? 48 : stageIdx === 1 ? 24 : 0, JAZZ_SPRING);

    const progressPct =
      stageIdx === 0
        ? 33
        : stageIdx === 1
          ? nonLinearInterpolate(local, [24, 38], [33, 66], FAST_TO_GLIDE)
          : nonLinearInterpolate(local, [48, 62], [66, 100], FAST_TO_GLIDE);

    const macroW = isVertical ? 880 : 1060;
    const app = PROMO_COPY.pipeline.applicants[0];
    // Bottom-right lip of status pill
    const cursorPos = isVertical ? { x: 816, y: 98 } : { x: 976, y: 108 };

    return (
      <MacroLensCutaway
        theme="dark"
        isVertical={isVertical}
        accent={isAccepted ? 'crimson' : 'coral'}
        tag={PROMO_COPY.pipeline.macroTag}
        duration={96}
        localFrame={local}
        dollyFrom={0.98}
        dollyTo={1.06}
        rx={5}
        ry={6}
        rzFrom={1.8}
        rzTo={-0.5}
      >
        <div
          style={{
            position: 'relative',
            width: macroW,
            padding: isVertical ? '36px 32px' : '44px 48px',
            borderRadius: 28,
            backgroundColor: isAccepted ? t.crimsonBg : t.surface,
            border: `2px solid ${isAccepted ? t.crimson : t.borderStrong}`,
            boxShadow: `0 32px 72px -18px ${t.shadow}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 28,
          }}
        >
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <div
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: 18,
                  backgroundColor: isAccepted ? t.crimson : t.accent,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: FONT_DISPLAY,
                  fontSize: 26,
                  fontWeight: 900,
                  color: '#ffffff',
                }}
              >
                {app.initials}
              </div>
              <div>
                <div style={{ fontFamily: FONT_DISPLAY, fontSize: isVertical ? 32 : 36, fontWeight: 900, color: t.fg }}>
                  {app.name}
                </div>
                <div style={{ fontFamily: FONT_SANS, fontSize: 18, color: t.muted, marginTop: 2 }}>
                  {app.role} · {app.match}% Match
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '14px 24px',
                borderRadius: 9999,
                backgroundColor: isAccepted ? t.crimson : t.accent,
                color: '#ffffff',
                fontFamily: FONT_MONO,
                fontSize: isVertical ? 18 : 20,
                fontWeight: 700,
                transform: `scale(${interpolate(stageSnap, [0, 0.45, 1], [0.88, 1.08, 1])})`,
              }}
            >
              {isAccepted && <Check size={18} strokeWidth={2.5} />}
              <span>{PROMO_COPY.pipeline.stages[stageIdx]}</span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              {PROMO_COPY.pipeline.stages.map((st, idx) => {
                const reached = stageIdx >= idx;
                return (
                  <span
                    key={st}
                    style={{
                      fontFamily: FONT_MONO,
                      fontSize: 15,
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      color: reached && idx === 2 ? t.crimson : reached ? t.accent : t.subtle,
                    }}
                  >
                    {st}
                  </span>
                );
              })}
            </div>
            <div style={{ height: 12, borderRadius: 9999, backgroundColor: t.inset, overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  width: `${progressPct}%`,
                  borderRadius: 9999,
                  background: isAccepted ? `linear-gradient(90deg, ${t.accent}, ${t.crimson})` : t.accent,
                }}
              />
            </div>
          </div>

          <AnimatedCursor
            frame={local}
            theme="dark"
            x={cursorPos.x}
            y={cursorPos.y}
            clickFrames={[24, 48]}
            rippleColor={t.crimson}
          />
        </div>
      </MacroLensCutaway>
    );
  }

  // Sub-shot 3: 192..288 — SplitTriptych densely filled for 9:16
  if (frame < 288) {
    const queueStrings = PROMO_COPY.pipeline.batchQueue.map(
      (q) => `${q.initials} · ${q.name} · ${q.status}`
    );
    return (
      <SplitTriptych
        theme="dark"
        isVertical={isVertical}
        accent="crimson"
        duration={96}
        localFrame={frame - 192}
        stripItems={queueStrings}
        stripLabel="BATCH PIPELINE"
        bottomMarquee={PROMO_COPY.pipeline.bottomMarquee}
      >
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: isVertical ? 22 : 20, maxWidth: 900 }}>
          <div style={{ fontFamily: FONT_DISPLAY, fontSize: isVertical ? 68 : 78, fontWeight: 900, lineHeight: 0.96, letterSpacing: '-0.04em', color: t.fg }}>
            {PROMO_COPY.pipeline.triptychHeadline}
          </div>
          <div style={{ fontFamily: FONT_SANS, fontSize: isVertical ? 25 : 24, color: t.muted, lineHeight: 1.35 }}>
            {PROMO_COPY.pipeline.triptychSub}
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {PROMO_COPY.pipeline.stats.map((st, idx) => (
              <span
                key={st}
                style={{
                  padding: '10px 18px',
                  borderRadius: 12,
                  backgroundColor: idx === 2 ? t.crimsonBg : t.surface,
                  border: `1px solid ${idx === 2 ? t.crimson : t.borderStrong}`,
                  fontFamily: FONT_MONO,
                  fontSize: 15,
                  fontWeight: 700,
                  color: idx === 2 ? t.crimson : t.fg,
                }}
              >
                {st}
              </span>
            ))}
          </div>

          <div className="flex flex-col gap-2.5">
            {PROMO_COPY.pipeline.batchQueue.slice(0, isVertical ? 3 : 2).map((row) => (
              <GlassCard
                key={row.initials}
                globalFrame={globalFrame}
                theme="dark"
                accent={row.status === 'ACCEPTED' ? 'crimson' : 'coral'}
                padding="14px 20px"
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
              >
                <span style={{ fontFamily: FONT_DISPLAY, fontSize: 19, fontWeight: 800, color: t.fg }}>
                  {row.name} · {row.role}
                </span>
                <span style={{ fontFamily: FONT_MONO, fontSize: 13, fontWeight: 700, color: t.crimson }}>
                  {row.status} ✓
                </span>
              </GlassCard>
            ))}
          </div>
        </div>
      </SplitTriptych>
    );
  }

  // Sub-shot 4: 288..384 (f2220) — Payoff Wide (synced Kevin J. ACCEPTED) -> ArpeggioWipe (366..384)
  const payoffLocal = frame - 288;
  return (
    <SceneShell
      globalFrame={globalFrame}
      isVertical={isVertical}
      theme="dark"
      eyebrow={PROMO_COPY.pipeline.eyebrow}
      headline={PROMO_COPY.pipeline.headline}
      accent="crimson"
    >
      <CameraRig
        shotFrame={payoffLocal}
        duration={96}
        dollyFrom={0.97}
        dollyTo={0.92}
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
            url={PROMO_COPY.pipeline.url}
            width={metrics.width}
            height={metrics.height}
            accent="crimson"
          >
            <div
              style={{
                padding: isVertical ? '22px 24px' : '30px 42px',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: isVertical ? 14 : 20,
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: isVertical ? 12 : 18 }}>
                {PROMO_COPY.pipeline.stats.map((st, idx) => (
                  <div
                    key={st}
                    style={{
                      padding: isVertical ? '14px 14px' : '18px 24px',
                      borderRadius: 16,
                      backgroundColor: idx === 2 ? t.crimsonBg : t.elevated,
                      border: `1px solid ${idx === 2 ? t.crimson : t.borderStrong}`,
                    }}
                  >
                    <div
                      className="tabular-nums"
                      style={{
                        fontFamily: FONT_DISPLAY,
                        fontSize: isVertical ? 23 : 30,
                        fontWeight: 900,
                        color: idx === 2 ? t.crimson : idx === 1 ? t.accent : t.fg,
                      }}
                    >
                      {st}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col flex-1 justify-between" style={{ gap: isVertical ? 10 : 14 }}>
                {visibleApplicants.map((app) => {
                  const stageIdx = app.endStage;
                  const isAccepted = stageIdx === 2;
                  return (
                    <div
                      key={app.id}
                      style={{
                        padding: isVertical ? '16px 18px' : '20px 28px',
                        borderRadius: 16,
                        backgroundColor: isAccepted ? t.crimsonBg : t.elevated,
                        border: `1.5px solid ${isAccepted ? `rgba(${t.crimsonRgb}, ${0.48 + glint * 0.32})` : t.border}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 14,
                        flex: 1,
                      }}
                    >
                      <div className="flex items-center gap-3.5">
                        <div
                          style={{
                            width: 42,
                            height: 42,
                            borderRadius: 12,
                            backgroundColor: isAccepted ? t.crimson : t.accent,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontFamily: FONT_DISPLAY,
                            fontSize: 15,
                            fontWeight: 900,
                            color: '#ffffff',
                          }}
                        >
                          {app.initials}
                        </div>
                        <div>
                          <div style={{ fontFamily: FONT_DISPLAY, fontSize: isVertical ? 19 : 21, fontWeight: 800, color: t.fg }}>
                            {app.name}
                          </div>
                          <div style={{ fontFamily: FONT_SANS, fontSize: 13, color: t.muted }}>
                            {app.role}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="tabular-nums" style={{ fontFamily: FONT_MONO, fontSize: 14, fontWeight: 700, color: t.muted }}>
                          {app.match}%
                        </span>
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '7px 14px',
                            borderRadius: 9999,
                            backgroundColor: isAccepted ? t.crimson : t.accentBg,
                            border: `1px solid ${isAccepted ? t.crimson : t.accent}`,
                            fontFamily: FONT_MONO,
                            fontSize: 12,
                            fontWeight: 700,
                            color: isAccepted ? '#ffffff' : t.fg,
                          }}
                        >
                          {isAccepted && <Check size={14} strokeWidth={2.5} />}
                          <span>{PROMO_COPY.pipeline.stages[stageIdx]}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </BrowserMockup>
        </AbsoluteFill>
      </CameraRig>

      {frame >= 366 && (
        <ArpeggioWipe
          localFrame={frame - 366}
          duration={18}
          theme="dark"
          accent="crimson"
        />
      )}
    </SceneShell>
  );
};
