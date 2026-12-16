import { describe, expect, it } from 'vitest';
import {
  AUDIO_FADE_START_FRAME,
  BPM,
  DURATION_IN_FRAMES,
  ECLIPSE_DURATION_FRAMES,
  ECLIPSE_TRIGGER_FRAME,
  FPS,
  FRAMES_PER_BAR,
  FRAMES_PER_BEAT,
  FRAMES_PER_EIGHTH,
  FRAMES_PER_SIXTEENTH,
  SCENE_TIMINGS,
  TOTAL_BARS,
  TOTAL_BEATS,
  arpeggioDelay,
  barToFrame,
  beatToFrame,
  syncopatedHit,
  walkingBassPulse,
} from './rhythm';

describe('150 BPM Dual-Theme Jazz Fusion Rhythm Engine', () => {
  it('locks 28 bars (112 beats) at 150 BPM and 60fps to exact integers with zero drift', () => {
    expect(FPS).toBe(60);
    expect(BPM).toBe(150);
    expect(TOTAL_BARS).toBe(28);
    expect(TOTAL_BEATS).toBe(112);
    expect(FRAMES_PER_BEAT).toBe(24);
    expect(FRAMES_PER_BAR).toBe(96);
    expect(FRAMES_PER_EIGHTH).toBe(12);
    expect(FRAMES_PER_SIXTEENTH).toBe(6);
    expect(DURATION_IN_FRAMES).toBe(2688);

    expect(beatToFrame(0)).toBe(0);
    expect(beatToFrame(112)).toBe(2688);
    expect(barToFrame(8)).toBe(768);
    expect(barToFrame(16)).toBe(1536);
    expect(barToFrame(24)).toBe(2304);
    expect(barToFrame(28)).toBe(2688);
    expect(AUDIO_FADE_START_FRAME).toBe(2592);
    expect(ECLIPSE_TRIGGER_FRAME).toBe(1512);
    expect(ECLIPSE_DURATION_FRAMES).toBe(39);
  });

  it('aligns all 8 scenes contiguously from frame 0 to 2688 without gaps or drift', () => {
    const ordered = [
      SCENE_TIMINGS.hook,
      SCENE_TIMINGS.brandReveal,
      SCENE_TIMINGS.postRoles,
      SCENE_TIMINGS.filterTalent,
      SCENE_TIMINGS.reviewFit,
      SCENE_TIMINGS.pipeline,
      SCENE_TIMINGS.recap,
      SCENE_TIMINGS.ctaEndCard,
    ];

    let cursor = 0;
    for (const scene of ordered) {
      expect(scene.from).toBe(cursor);
      expect(scene.durationInFrames).toBeGreaterThan(0);
      cursor += scene.durationInFrames;
    }
    expect(cursor).toBe(DURATION_IN_FRAMES);
  });

  it('generates smooth walking-bass quarter-note pulses (0 -> 1 -> 0)', () => {
    expect(walkingBassPulse(0)).toBe(0);
    expect(walkingBassPulse(2)).toBe(1);
    expect(walkingBassPulse(10)).toBeLessThan(walkingBassPulse(2));
    expect(walkingBassPulse(23)).toBeLessThan(0.1);
    expect(walkingBassPulse(24)).toBe(0);
    expect(walkingBassPulse(26)).toBe(1);
  });

  it('computes 16th-note (6f) and 8th-note (12f) arpeggio cascades', () => {
    expect(arpeggioDelay(0)).toBe(0);
    expect(arpeggioDelay(1)).toBe(6);
    expect(arpeggioDelay(4)).toBe(24);
    expect(arpeggioDelay(3, 12)).toBe(36);
  });

  it('triggers crisp syncopated glints strictly on the off-beats of 2 and 4 (beats 1.5 & 3.5)', () => {
    expect(syncopatedHit(0)).toBe(0);
    expect(syncopatedHit(24)).toBe(0);
    expect(syncopatedHit(37)).toBe(1);
    expect(syncopatedHit(85)).toBe(1);
    expect(syncopatedHit(barToFrame(8) + 37)).toBe(1);
  });
});
