'use client';

import React, { useEffect, useRef } from 'react';

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}

export function MagneticButton({
  children,
  className = '',
  strength = 28,
  onPointerMove,
  onPointerEnter,
  onPointerLeave,
  style,
  ...props
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const prefersReducedMotion = useRef(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => {
      prefersReducedMotion.current = mediaQuery.matches;
      if (mediaQuery.matches && ref.current) {
        ref.current.style.setProperty('--magnetic-x', '0px');
        ref.current.style.setProperty('--magnetic-y', '0px');
      }
    };

    updatePreference();
    mediaQuery.addEventListener('change', updatePreference);
    return () => mediaQuery.removeEventListener('change', updatePreference);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerMove?.(e);
    if (prefersReducedMotion.current || e.pointerType !== 'mouse') return;
    const el = ref.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const distanceX = e.clientX - centerX;
    const distanceY = e.clientY - centerY;

    const pullX = (distanceX / (rect.width / 2)) * strength;
    const pullY = (distanceY / (rect.height / 2)) * strength;

    el.style.setProperty('--magnetic-x', `${pullX}px`);
    el.style.setProperty('--magnetic-y', `${pullY}px`);
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerEnter?.(e);
    if (e.pointerType === 'mouse' && !prefersReducedMotion.current) {
      ref.current?.style.setProperty('--magnetic-duration', '120ms');
    }
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerLeave?.(e);
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--magnetic-x', '0px');
    el.style.setProperty('--magnetic-y', '0px');
    el.style.setProperty('--magnetic-duration', '550ms');
  };

  return (
    <button
      ref={ref}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      style={{
        ...style,
        transform: 'translate3d(var(--magnetic-x, 0px), var(--magnetic-y, 0px), 0)',
        transition: 'transform var(--magnetic-duration, 550ms) cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className={`igloo-magnetic-button relative inline-flex items-center justify-center cursor-pointer select-none active:scale-95 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
