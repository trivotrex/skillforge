/**
 * 150 BPM Exact Integer Rhythm Engine for `public/Calculus_of_Motion.mp3`.
 * Zero frame drift across all 28 bars (44.8s = 112 beats = 2,688 frames @ 60fps).
 */

export const FPS = 60;
export const BPM = 150;
export const TOTAL_BARS = 28;
export const TOTAL_BEATS = 112;
export const DURATION_IN_FRAMES = 2688; // 44.8s exact

export const FRAMES_PER_BEAT = 24; // 0.4s — upright walking bass pulse
export const FRAMES_PER_BAR = 96; // 1.6s — phrasing anchor
export const FRAMES_PER_EIGHTH = 12; // 0.2s — ride cymbal / UI snaps
export const FRAMES_PER_SIXTEENTH = 6; // 0.1s — rapid piano arpeggio cascades

/**
 * Exact Forge Eclipse Light -> Dark theme transition timing (`650ms` @ 60fps = 39f).
 * Triggered when the cursor clicks the browser's Moon theme toggle at frame 1512.
 */
export const ECLIPSE_TRIGGER_FRAME = 1512;
export const ECLIPSE_DURATION_FRAMES = 39;

/**
 * Converts a musical beat index (supports fractional beats like 1.5, 3.5)
 * into an exact integer frame on the 60fps timeline.
 */
export function beatToFrame(beat: number): number {
  return Math.round(beat * FRAMES_PER_BEAT);
}

/**
 * Converts a 4/4 musical bar index into an exact integer frame on the 60fps timeline.
 */
export function barToFrame(bar: number): number {
  return Math.round(bar * FRAMES_PER_BAR);
}

/**
 * Converts a frame number back into its continuous beat value.
 */
export function frameToBeat(frame: number): number {
  return frame / FRAMES_PER_BEAT;
}

/**
 * Smooth quarter-note upright walking-bass propulsion envelope (0 -> 1 -> 0).
 */
export function walkingBassPulse(frame: number, decayRate = 4.2): number {
  const safeFrame = Math.max(0, frame);
  const p = (safeFrame % FRAMES_PER_BEAT) / FRAMES_PER_BEAT;
  const attack = 2 / FRAMES_PER_BEAT;

  if (p < attack) {
    const t = p / attack;
    return 1 - Math.pow(1 - t, 2);
  }

  const decayT = (p - attack) / (1 - attack);
  const floor = Math.exp(-decayRate);
  const raw = Math.exp(-decayRate * decayT);
  return Math.max(0, Math.min(1, (raw - floor) / (1 - floor)));
}

/**
 * Ascending arpeggio stagger offset in frames for chips, list items, and kinetic word runs.
 */
export function arpeggioDelay(index: number, subdivision: 6 | 12 = 6): number {
  return Math.max(0, index) * subdivision;
}

/**
 * Crisp syncopated jazz glint pulse firing on the off-beat eighth notes
 * (the "and" of beats 2 and 4 -> beats 1.5 and 3.5 in every 4-beat bar).
 */
export function syncopatedHit(frame: number, decayFrames = 11): number {
  if (frame < 0) return 0;
  const frameInBar = frame % FRAMES_PER_BAR;
  const hitFrames = [36, 84];

  let peak = 0;
  for (const hit of hitFrames) {
    const dt = frameInBar - hit;
    if (dt >= 0 && dt <= decayFrames) {
      if (dt === 0) {
        peak = Math.max(peak, 0.72);
      } else if (dt === 1) {
        peak = Math.max(peak, 1);
      } else {
        const decayT = (dt - 1) / (decayFrames - 1);
        const floor = Math.exp(-5.2);
        const val = (Math.exp(-5.2 * decayT) - floor) / (1 - floor);
        peak = Math.max(peak, Math.max(0, val));
      }
    }
  }

  return peak;
}

export interface SceneTiming {
  id: string;
  label: string;
  section: 'A0' | 'B1' | 'C2';
  theme: 'light' | 'dark' | 'mixed';
  startBar: number;
  endBar: number;
  from: number;
  durationInFrames: number;
}

const makeScene = (
  id: string,
  label: string,
  section: 'A0' | 'B1' | 'C2',
  theme: 'light' | 'dark' | 'mixed',
  startBar: number,
  endBar: number
): SceneTiming => {
  const from = barToFrame(startBar);
  const to = barToFrame(endBar);
  return {
    id,
    label,
    section,
    theme,
    startBar,
    endBar,
    from,
    durationInFrames: to - from,
  };
};

export const SCENE_TIMINGS = {
  hook: makeScene('hook', 'Scene 1: Recruitment Chaos Hook (Light)', 'A0', 'light', 0, 4),
  brandReveal: makeScene('brandReveal', 'Scene 2: Brand Slam + Audience Slices (Light)', 'A0', 'light', 4, 8),
  postRoles: makeScene('postRoles', 'Scene 3: Feature 1 — Post Exact Roles (Light)', 'B1', 'light', 8, 12),
  filterTalent: makeScene('filterTalent', 'Scene 4: Feature 2 — Filter Talent + Forge Eclipse', 'B1', 'light', 12, 16),
  reviewFit: makeScene('reviewFit', 'Scene 5: Feature 3 — Skill Match Review (Dark)', 'B1', 'dark', 16, 20),
  pipeline: makeScene('pipeline', 'Scene 6: Feature 4 — Zero-Spreadsheet Pipeline (Dark)', 'B1', 'dark', 20, 24),
  recap: makeScene('recap', 'Scene 7: Rapid-Fire Jazz Recap (Light/Dark)', 'C2', 'mixed', 24, 26),
  ctaEndCard: makeScene('ctaEndCard', 'Scene 8: Clean Dark CTA End-Card', 'C2', 'dark', 26, 28),
} as const;

export const AUDIO_FADE_START_FRAME = barToFrame(27); // 2592 (43.2s -> 44.8s = 96-frame fade)
