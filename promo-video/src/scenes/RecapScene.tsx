import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { CheckCircle2, Code2, Gauge, Users } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { SceneShell } from '../components/SceneShell';
import {
  ArpeggioWipe,
  CameraRig,
  FlashStinger,
} from '../components/interstitials';
import { PROMO_COPY, THEME_PALETTES } from '../data/promoContent';
import { FONT_DISPLAY, FONT_MONO } from '../lib/fonts';

interface SceneProps {
  globalFrame: number;
  isVertical: boolean;
}

const BEAT_ICONS = [Code2, Users, Gauge, CheckCircle2] as const;

/**
 * Act 3 Finale Recap (Bars 24–26 | Frames 2304..2496 | Explosive Main Hook Drop @ 38.4s):
 * - 0..16: "POST." stinger
 * - 16..42: Card 1 — COMPFEST 18 · 11 Open Slots (Light)
 * - 42..58: "FILTER." stinger
 * - 58..84: Card 2 — 41+ Universities Verified (Light)
 * - 84..100: "MATCH." stinger
 * - 100..130: Card 3 — 96% Skill Match (Dark)
 * - 130..176 (f2440 & f2460): Card 4 — 142 Applicants · 1 Workspace (Dark, NO duplicate SHIP. flash!)
 * - 176..192: Diagonal ArpeggioWipe into clean stillness CTA
 */
export const RecapScene: React.FC<SceneProps> = ({
  globalFrame,
  isVertical,
}) => {
  const frame = useCurrentFrame(); // 0..192

  // Stinger windows (aligned with JazzTelemetryOverlay.HIDDEN_RANGES)
  if (frame < 16) {
    const b = PROMO_COPY.recap.beats[0];
    return (
      <FlashStinger
        localFrame={frame}
        duration={16}
        invertFrames={6}
        text={b.stinger}
        eyebrow={b.stingerEyebrow}
        theme="dark"
        accent={b.accent}
        isVertical={isVertical}
      />
    );
  }
  if (frame >= 42 && frame < 58) {
    const b = PROMO_COPY.recap.beats[1];
    return (
      <FlashStinger
        localFrame={frame - 42}
        duration={16}
        invertFrames={6}
        text={b.stinger}
        eyebrow={b.stingerEyebrow}
        theme="dark"
        accent={b.accent}
        isVertical={isVertical}
      />
    );
  }
  if (frame >= 84 && frame < 100) {
    const b = PROMO_COPY.recap.beats[2];
    return (
      <FlashStinger
        localFrame={frame - 84}
        duration={16}
        invertFrames={6}
        text={b.stinger}
        eyebrow={b.stingerEyebrow}
        theme="dark"
        accent={b.accent}
        isVertical={isVertical}
      />
    );
  }

  let cardIdx = 0;
  let cardStart = 16;
  let cardDur = 26;

  if (frame >= 130) {
    cardIdx = 3;
    cardStart = 130;
    cardDur = 46;
  } else if (frame >= 100) {
    cardIdx = 2;
    cardStart = 100;
    cardDur = 30;
  } else if (frame >= 58) {
    cardIdx = 1;
    cardStart = 58;
    cardDur = 26;
  }

  const cardLocal = frame - cardStart;
  const beatData = PROMO_COPY.recap.beats[cardIdx];
  const t = THEME_PALETTES[beatData.theme];
  const accentHex = beatData.accent === 'crimson' ? t.crimson : t.accent;
  const accentBg = beatData.accent === 'crimson' ? t.crimsonBg : t.accentBg;
  const Icon = BEAT_ICONS[cardIdx];

  return (
    <SceneShell globalFrame={globalFrame} isVertical={isVertical} theme={beatData.theme}>
      <CameraRig
        shotFrame={cardLocal}
        duration={cardDur}
        dollyFrom={0.96}
        dollyTo={1.07}
        dutchFromDeg={cardIdx % 2 === 0 ? -2.8 : 2.8}
        dutchToDeg={cardIdx % 2 === 0 ? -0.8 : 0.8}
        rx={5}
        ry={cardIdx % 2 === 0 ? -9 : 9}
        enterWhip={cardIdx % 2 === 0 ? 'left' : 'right'}
        enterFrames={5}
      >
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            padding: isVertical ? '160px 48px 180px' : '64px 100px',
          }}
        >
          <GlassCard
            globalFrame={globalFrame}
            theme={beatData.theme}
            accent={beatData.accent}
            borderRadius={28}
            padding={isVertical ? '48px 36px' : '60px 72px'}
            style={{
              width: isVertical ? 840 : 1080,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 24,
            }}
          >
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: 16,
                backgroundColor: accentBg,
                border: `1.5px solid ${accentHex}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon size={28} strokeWidth={1.75} color={accentHex} />
            </div>

            <div
              style={{
                fontFamily: FONT_DISPLAY,
                fontSize: isVertical ? 54 : 70,
                fontWeight: 900,
                lineHeight: 0.98,
                letterSpacing: '-0.035em',
                color: t.fg,
              }}
            >
              {beatData.flashLabel}
            </div>

            <div
              style={{
                padding: '10px 22px',
                borderRadius: 12,
                backgroundColor: t.inset,
                border: `1px solid ${t.borderStrong}`,
                fontFamily: FONT_MONO,
                fontSize: isVertical ? 20 : 22,
                fontWeight: 700,
                letterSpacing: '0.06em',
                color: accentHex,
              }}
            >
              {beatData.flashMetric}
            </div>
          </GlassCard>
        </AbsoluteFill>
      </CameraRig>

      {frame >= 176 && (
        <ArpeggioWipe
          localFrame={frame - 176}
          duration={16}
          theme="dark"
          accent="crimson"
        />
      )}
    </SceneShell>
  );
};
