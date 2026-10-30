import React from 'react';

interface NextNIconProps {
  className?: string;
  showCircle?: boolean;
}

export function NextNIcon({ className = 'w-5 h-5', showCircle = false }: NextNIconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 180 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Next.js N icon"
    >
      {showCircle && <circle cx="90" cy="90" r="90" fill="currentColor" />}
      <g>
        {/* Diagonal and left bar */}
        <path
          d="M149.508 157.52L69.142 54H54V125.97H66.1136V69.3836L139.999 164.845C143.333 162.614 146.509 160.165 149.508 157.52Z"
          fill="url(#sf_next_g1)"
        />
        {/* Right vertical bar */}
        <rect
          x="115"
          y="54"
          width="12"
          height="72"
          fill="url(#sf_next_g2)"
        />
      </g>
      <defs>
        <linearGradient
          id="sf_next_g1"
          x1="109"
          y1="116.5"
          x2="144.5"
          y2="160.5"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <linearGradient
          id="sf_next_g2"
          x1="121"
          y1="54"
          x2="120.799"
          y2="106.875"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
}
