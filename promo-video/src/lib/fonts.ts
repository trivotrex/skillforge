import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import { loadFont as loadPlusJakarta } from '@remotion/google-fonts/PlusJakartaSans';
import { loadFont as loadJetBrainsMono } from '@remotion/google-fonts/JetBrainsMono';

const inter = loadInter('normal', {
  weights: ['700', '800', '900'],
  subsets: ['latin'],
});

const jakarta = loadPlusJakarta('normal', {
  weights: ['400', '500', '600', '700', '800'],
  subsets: ['latin'],
});

const jetbrains = loadJetBrainsMono('normal', {
  weights: ['500', '600', '700'],
  subsets: ['latin'],
});

export const FONT_DISPLAY = inter.fontFamily;
export const FONT_SANS = jakarta.fontFamily;
export const FONT_MONO = jetbrains.fontFamily;
