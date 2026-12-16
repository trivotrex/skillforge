import React from 'react';
import { THEME_PALETTES, ThemeMode } from '../data/promoContent';
import { FONT_DISPLAY } from '../lib/fonts';

interface BrandMarkProps {
  theme: ThemeMode;
  iconSize?: number;
  showWordmark?: boolean;
  wordmarkSize?: number;
  chromaticSplitPx?: number;
}

const ForgeGlyph: React.FC<{
  size: number;
  tileFill: string;
  tileStroke: string;
  bracketFill: string;
  coreFill: string;
}> = ({ size, tileFill, tileStroke, bracketFill, coreFill }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <rect
      x="0.75"
      y="0.75"
      width="46.5"
      height="46.5"
      rx="11.5"
      fill={tileFill}
      stroke={tileStroke}
      strokeWidth="1.5"
    />
    <g transform="translate(8 8)">
      <path
        d="M6 4H18A1 1 0 0 1 19 5V9A1 1 0 0 1 18 10H11.5A1.5 1.5 0 0 0 10 11.5V18A1 1 0 0 1 9 19H5A1 1 0 0 1 4 18V6A2 2 0 0 1 6 4Z"
        fill={bracketFill}
      />
      <path
        d="M26 28H14A1 1 0 0 1 13 27V23A1 1 0 0 1 14 22H20.5A1.5 1.5 0 0 0 22 20.5V14A1 1 0 0 1 23 13H27A1 1 0 0 1 28 14V26A2 2 0 0 1 26 28Z"
        fill={bracketFill}
      />
      <rect x="13" y="13" width="6" height="6" rx="1.5" fill={coreFill} />
    </g>
  </svg>
);

export const BrandMark: React.FC<BrandMarkProps> = ({
  theme,
  iconSize = 56,
  showWordmark = true,
  wordmarkSize = 72,
  chromaticSplitPx = 0,
}) => {
  const t = THEME_PALETTES[theme];
  const hasSplit = Math.abs(chromaticSplitPx) > 0.25;
  const tileFill = theme === 'light' ? '#f7f4ee' : '#161513';
  const tileStroke = theme === 'light' ? '#e5ddd0' : '#2f2b27';
  const bracketFill = theme === 'light' ? '#1f1b16' : '#efe9de';
  const blendMode = theme === 'light' ? 'multiply' : 'screen';

  return (
    <div className="relative inline-flex items-center gap-5 select-none">
      {hasSplit && (
        <div
          className="absolute inset-0 inline-flex items-center gap-5 pointer-events-none"
          style={{
            transform: `translateX(${-chromaticSplitPx}px)`,
            opacity: 0.48,
            mixBlendMode: blendMode,
          }}
        >
          <ForgeGlyph
            size={iconSize}
            tileFill={tileFill}
            tileStroke={tileStroke}
            bracketFill={t.accent}
            coreFill={t.accent}
          />
          {showWordmark && (
            <span
              style={{
                fontFamily: FONT_DISPLAY,
                fontSize: wordmarkSize,
                fontWeight: 900,
                letterSpacing: '-0.04em',
                lineHeight: 1,
                color: t.accent,
              }}
            >
              SKILLFORGE
            </span>
          )}
        </div>
      )}

      {hasSplit && (
        <div
          className="absolute inset-0 inline-flex items-center gap-5 pointer-events-none"
          style={{
            transform: `translateX(${chromaticSplitPx}px)`,
            opacity: 0.36,
            mixBlendMode: blendMode,
          }}
        >
          <ForgeGlyph
            size={iconSize}
            tileFill={tileFill}
            tileStroke={tileStroke}
            bracketFill={t.crimson}
            coreFill={t.crimson}
          />
          {showWordmark && (
            <span
              style={{
                fontFamily: FONT_DISPLAY,
                fontSize: wordmarkSize,
                fontWeight: 900,
                letterSpacing: '-0.04em',
                lineHeight: 1,
                color: t.crimson,
              }}
            >
              SKILLFORGE
            </span>
          )}
        </div>
      )}

      <div className="relative inline-flex items-center gap-5">
        <ForgeGlyph
          size={iconSize}
          tileFill={tileFill}
          tileStroke={tileStroke}
          bracketFill={bracketFill}
          coreFill={t.accent}
        />
        {showWordmark && (
          <span
            style={{
              fontFamily: FONT_DISPLAY,
              fontSize: wordmarkSize,
              fontWeight: 900,
              letterSpacing: '-0.04em',
              lineHeight: 1,
              color: t.fg,
            }}
          >
            SKILLFORGE
          </span>
        )}
      </div>
    </div>
  );
};
