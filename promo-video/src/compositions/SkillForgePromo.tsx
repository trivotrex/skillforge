import React from 'react';
import {
  AbsoluteFill,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { AudioTrackLayer } from '../components/AudioTrackLayer';
import { getBrowserStageMetrics } from '../components/BrowserMockup';
import {
  ForgeEclipseOverlay,
  getForgeEclipseClipPath,
} from '../components/ForgeEclipseOverlay';
import { JazzTelemetryOverlay } from '../components/interstitials';
import {
  ECLIPSE_DURATION_FRAMES,
  ECLIPSE_TRIGGER_FRAME,
  SCENE_TIMINGS,
} from '../lib/rhythm';
import { BrandRevealScene } from '../scenes/BrandRevealScene';
import { CtaEndCardScene } from '../scenes/CtaEndCardScene';
import { FilterTalentScene } from '../scenes/FilterTalentScene';
import { HookScene } from '../scenes/HookScene';
import { PipelineScene } from '../scenes/PipelineScene';
import { PostRolesScene } from '../scenes/PostRolesScene';
import { RecapScene } from '../scenes/RecapScene';
import { ReviewFitScene } from '../scenes/ReviewFitScene';

interface SceneSlot {
  key: string;
  from: number;
  duration: number;
  name: string;
  render: (globalFrame: number, isVertical: boolean) => React.ReactNode;
}

export const SkillForgePromo: React.FC = () => {
  const globalFrame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isVertical = height > width;

  const browserMetrics = getBrowserStageMetrics(isVertical);
  const eclipseOrigin = browserMetrics.toggleScreenOrigin;
  const eclipseClipPath = getForgeEclipseClipPath(
    globalFrame,
    eclipseOrigin,
    width,
    height
  );

  // Light-theme prefix scenes (Bars 0..16, extending FilterTalent cleanly through Eclipse end at 1551)
  const lightSlots: SceneSlot[] = [
    {
      key: 'hook',
      from: SCENE_TIMINGS.hook.from,
      duration: SCENE_TIMINGS.hook.durationInFrames,
      name: SCENE_TIMINGS.hook.label,
      render: (gf, v) => <HookScene globalFrame={gf} isVertical={v} />,
    },
    {
      key: 'brandReveal',
      from: SCENE_TIMINGS.brandReveal.from,
      duration: SCENE_TIMINGS.brandReveal.durationInFrames,
      name: SCENE_TIMINGS.brandReveal.label,
      render: (gf, v) => <BrandRevealScene globalFrame={gf} isVertical={v} />,
    },
    {
      key: 'postRoles',
      from: SCENE_TIMINGS.postRoles.from,
      duration: SCENE_TIMINGS.postRoles.durationInFrames,
      name: SCENE_TIMINGS.postRoles.label,
      render: (gf, v) => <PostRolesScene globalFrame={gf} isVertical={v} />,
    },
    {
      key: 'filterTalent',
      from: SCENE_TIMINGS.filterTalent.from,
      duration: ECLIPSE_TRIGGER_FRAME + ECLIPSE_DURATION_FRAMES - SCENE_TIMINGS.filterTalent.from,
      name: SCENE_TIMINGS.filterTalent.label,
      render: (gf, v) => <FilterTalentScene globalFrame={gf} isVertical={v} />,
    },
  ];

  // Dark-theme continuation scenes (Bars 20..28)
  const darkSlots: SceneSlot[] = [
    {
      key: 'pipeline',
      from: SCENE_TIMINGS.pipeline.from,
      duration: SCENE_TIMINGS.pipeline.durationInFrames,
      name: SCENE_TIMINGS.pipeline.label,
      render: (gf, v) => <PipelineScene globalFrame={gf} isVertical={v} />,
    },
    {
      key: 'recap',
      from: SCENE_TIMINGS.recap.from,
      duration: SCENE_TIMINGS.recap.durationInFrames,
      name: SCENE_TIMINGS.recap.label,
      render: (gf, v) => <RecapScene globalFrame={gf} isVertical={v} />,
    },
    {
      key: 'ctaEndCard',
      from: SCENE_TIMINGS.ctaEndCard.from,
      duration: SCENE_TIMINGS.ctaEndCard.durationInFrames,
      name: SCENE_TIMINGS.ctaEndCard.label,
      render: (gf, v) => <CtaEndCardScene globalFrame={gf} isVertical={v} />,
    },
  ];

  const reviewStart = ECLIPSE_TRIGGER_FRAME; // 1512
  const reviewEnd = SCENE_TIMINGS.reviewFit.from + SCENE_TIMINGS.reviewFit.durationInFrames; // 1920

  return (
    <AbsoluteFill
      style={{
        backgroundColor:
          globalFrame >= ECLIPSE_TRIGGER_FRAME + ECLIPSE_DURATION_FRAMES
            ? '#161513'
            : '#f7f4ee',
        overflow: 'hidden',
      }}
    >
      {/* Light Theme Scenes (0 -> Forge Eclipse completion) */}
      <AbsoluteFill style={{ zIndex: 10, isolation: 'isolate' }}>
        {lightSlots.map((slot) => (
          <Sequence
            key={slot.key}
            from={slot.from}
            durationInFrames={slot.duration}
            name={slot.name}
          >
            {slot.render(globalFrame, isVertical)}
          </Sequence>
        ))}
      </AbsoluteFill>

      {/* Feature 3: Dark Theme ("Warm Charcoal") revealed radially via Forge Eclipse */}
      <Sequence
        from={reviewStart}
        durationInFrames={reviewEnd - reviewStart}
        name={SCENE_TIMINGS.reviewFit.label}
      >
        <AbsoluteFill
          style={{
            zIndex: 50,
            isolation: 'isolate',
            clipPath: eclipseClipPath,
            WebkitClipPath: eclipseClipPath,
          }}
        >
          <ReviewFitScene globalFrame={globalFrame} isVertical={isVertical} />
        </AbsoluteFill>
      </Sequence>

      {/* Dark Theme Continuation Scenes (Bars 20 -> 28) */}
      <AbsoluteFill style={{ zIndex: 60, isolation: 'isolate' }}>
        {darkSlots.map((slot) => (
          <Sequence
            key={slot.key}
            from={slot.from}
            durationInFrames={slot.duration}
            name={slot.name}
          >
            {slot.render(globalFrame, isVertical)}
          </Sequence>
        ))}
      </AbsoluteFill>

      <JazzTelemetryOverlay globalFrame={globalFrame} isVertical={isVertical} />
      <ForgeEclipseOverlay
        globalFrame={globalFrame}
        origin={eclipseOrigin}
        width={width}
        height={height}
      />
      <AudioTrackLayer />
    </AbsoluteFill>
  );
};
