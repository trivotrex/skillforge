import './styles/globals.css';
import './lib/fonts';
import React from 'react';
import { Composition } from 'remotion';
import { SkillForgePromo } from './compositions/SkillForgePromo';
import { DURATION_IN_FRAMES, FPS } from './lib/rhythm';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="SkillForgePromoLandscape"
        component={SkillForgePromo}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="SkillForgePromoVertical"
        component={SkillForgePromo}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
    </>
  );
};
