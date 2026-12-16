import React from 'react';
import { AbsoluteFill } from 'remotion';
import { THEME_PALETTES, ThemeMode } from '../../data/promoContent';
import { FONT_MONO } from '../../lib/fonts';
import {
  ECLIPSE_TRIGGER_FRAME,
  FRAMES_PER_SIXTEENTH,
  SCENE_TIMINGS,
} from '../../lib/rhythm';

interface SectionCue {
  from: number;
  label: string;
}

const SECTION_CUES: SectionCue[] = [
  { from: SCENE_TIMINGS.hook.from, label: 'SKILLFORGE // CAMPUS RECRUITMENT' },
  { from: SCENE_TIMINGS.brandReveal.from, label: 'SKILLFORGE // ONE PLATFORM' },
  { from: SCENE_TIMINGS.postRoles.from, label: 'SKILLFORGE // 01 ROLE BUILDER' },
  { from: SCENE_TIMINGS.filterTalent.from, label: 'SKILLFORGE // 02 TALENT HUB' },
  { from: ECLIPSE_TRIGGER_FRAME, label: 'SKILLFORGE // 03 SKILL MATCH' },
  { from: SCENE_TIMINGS.pipeline.from, label: 'SKILLFORGE // 04 WORKSPACE' },
  { from: SCENE_TIMINGS.recap.from, label: 'SKILLFORGE // BUILT FOR CAMPUS' },
];

// Full-bleed flash stinger intervals where corner HUD stays hidden for clean contrast
const HIDDEN_RANGES: [number, number][] = [
  [96, 108],
  [744, 768],
  [1902, 1920],
  [2304, 2320],
  [2346, 2362],
  [2388, 2404],
];

/**
 * Clean viewer-facing HUD:
 * - Zero internal staging jargon ("BAR XX", "150 BPM", "ACT 1", "TRIPTYCH", "MACRO")
 * - Strictly synced to the active scene
 * - Respects 9:16 top safe zone (>= 110px)
 * - Auto-inverts colors per pill so cream/dark transitions always stay readable
 */
export const JazzTelemetryOverlay: React.FC<{
  globalFrame: number;
  isVertical: boolean;
}> = ({ globalFrame, isVertical }) => {
  if (globalFrame >= SCENE_TIMINGS.ctaEndCard.from) {
    return null;
  }

  const isStingerFrame = HIDDEN_RANGES.some(
    ([start, end]) => globalFrame >= start && globalFrame < end
  );
  if (isStingerFrame) {
    return null;
  }

  // Active viewer-facing section label
  let currentLabel = SECTION_CUES[0].label;
  for (const cue of SECTION_CUES) {
    if (globalFrame >= cue.from) {
      currentLabel = cue.label;
    }
  }

  // Automatic color inversion per corner pill to match underlying canvas/slab
  const inBrandSlices = globalFrame >= 480 && globalFrame < 744;
  const inDarkRecap = globalFrame >= 2404 && globalFrame < 2496;
  const inLightRecap = globalFrame >= 2320 && globalFrame < 2404;
  const pastEclipse = globalFrame >= ECLIPSE_TRIGGER_FRAME + 10 && globalFrame < 2304;

  let leftTheme: ThemeMode = 'light';
  let rightTheme: ThemeMode = 'light';

  if (inBrandSlices) {
    leftTheme = 'dark'; // Left/top editorial category slab is #1f1b16
    rightTheme = isVertical ? 'dark' : 'light';
  } else if (pastEclipse || inDarkRecap) {
    leftTheme = 'dark';
    rightTheme = 'dark';
  } else if (inLightRecap) {
    leftTheme = 'light';
    rightTheme = 'light';
  }

  const tl = THEME_PALETTES[leftTheme];
  const tr = THEME_PALETTES[rightTheme];
  const activeStep = Math.floor(globalFrame / FRAMES_PER_SIXTEENTH) % 8;

  const sideInset = isVertical ? 36 : 42;
  const topInset = isVertical ? 114 : 26;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 85, overflow: 'hidden' }}>
      {/* Top-Left: Clean Viewer Section Pill */}
      <div
        style={{
          position: 'absolute',
          top: topInset,
          left: sideInset,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          padding: '7px 14px',
          borderRadius: 9999,
          backgroundColor: tl.surfaceTranslucent,
          border: `1px solid ${tl.borderStrong}`,
          fontFamily: FONT_MONO,
          fontSize: isVertical ? 13 : 12,
          fontWeight: 700,
          letterSpacing: '0.08em',
          color: tl.fg,
        }}
      >
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: '9999px',
            backgroundColor: tl.accent,
          }}
        />
        <span>{currentLabel}</span>
      </div>

      {/* Top-Right: Clean 8-Step Pulse Meter */}
      <div
        style={{
          position: 'absolute',
          top: topInset,
          right: sideInset,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          padding: '9px 12px',
          borderRadius: 9999,
          backgroundColor: tr.surfaceTranslucent,
          border: `1px solid ${tr.borderStrong}`,
        }}
      >
        {Array.from({ length: 8 }, (_, idx) => {
          const isCurrent = idx === activeStep;
          const isAccent = idx === 3 || idx === 7;
          const bg = isCurrent
            ? isAccent
              ? tr.crimson
              : tr.accent
            : tr.borderStrong;
          return (
            <span
              key={idx}
              style={{
                width: 4,
                height: 14,
                borderRadius: 2,
                backgroundColor: bg,
                opacity: isCurrent ? 1 : 0.42,
              }}
            />
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
