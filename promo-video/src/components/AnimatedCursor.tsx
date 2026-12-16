import React from 'react';
import { interpolate } from 'remotion';
import { THEME_PALETTES, ThemeMode } from '../data/promoContent';
import { JAZZ_SPRING, jazzSpring } from '../lib/motion';

interface AnimatedCursorProps {
  frame: number;
  theme: ThemeMode;
  x: number;
  y: number;
  clickFrames?: number[];
  visible?: boolean;
  rippleColor?: string;
}

export const AnimatedCursor: React.FC<AnimatedCursorProps> = ({
  frame,
  theme,
  x,
  y,
  clickFrames = [],
  visible = true,
  rippleColor,
}) => {
  if (!visible) return null;

  const t = THEME_PALETTES[theme];
  const activeRipple = rippleColor ?? t.accent;

  let activePressScale = 1;
  let rippleRadius = 0;
  let rippleOpacity = 0;

  for (const cf of clickFrames) {
    const dt = frame - cf;
    if (dt >= 0 && dt <= 20) {
      const press = jazzSpring(dt, 0, JAZZ_SPRING);
      activePressScale =
        dt < 5
          ? interpolate(dt, [0, 4], [1, 0.8], { extrapolateRight: 'clamp' })
          : interpolate(press, [0, 1], [0.8, 1]);
      rippleRadius = interpolate(dt, [0, 18], [8, 52], {
        extrapolateRight: 'clamp',
      });
      rippleOpacity = interpolate(dt, [0, 3, 18], [0, 0.9, 0], {
        extrapolateRight: 'clamp',
      });
    }
  }

  const fill = theme === 'light' ? '#1f1b16' : '#ffffff';
  const stroke = theme === 'light' ? '#ffffff' : '#161513';

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        pointerEvents: 'none',
        zIndex: 70,
        transform: `translate(-4px, -4px) scale(${activePressScale})`,
      }}
    >
      {rippleOpacity > 0.01 && (
        <div
          style={{
            position: 'absolute',
            left: 4 - rippleRadius,
            top: 4 - rippleRadius,
            width: rippleRadius * 2,
            height: rippleRadius * 2,
            borderRadius: '9999px',
            border: `2.5px solid ${activeRipple}`,
            opacity: rippleOpacity,
            boxShadow: `0 0 18px ${activeRipple}`,
          }}
        />
      )}

      <svg
        width="34"
        height="34"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          filter:
            theme === 'light'
              ? 'drop-shadow(0 6px 12px rgba(31, 27, 22, 0.28))'
              : 'drop-shadow(0 6px 14px rgba(0, 0, 0, 0.72))',
        }}
      >
        <path
          d="M4.5 3.5L23.5 12.2L15.2 15.1L12.3 23.4L4.5 3.5Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
