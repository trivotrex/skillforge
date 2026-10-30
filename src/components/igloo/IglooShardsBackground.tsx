'use client';

import React, { useEffect, useRef } from 'react';

interface IglooShardsBackgroundProps {
  className?: string;
  showGrid?: boolean;
}

export function IglooShardsBackground({
  className = 'fixed inset-0 z-0',
  showGrid = true,
}: IglooShardsBackgroundProps) {
  const layersRef = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches) return;

    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let rafId = 0;

    const render = () => {
      rafId = 0;
      current.x += (target.x - current.x) * 0.14;
      current.y += (target.y - current.y) * 0.14;
      const layers = layersRef.current;
      const offsets = [25, -35, -18, 28, -12];
      const rotations = [0, 0, 18, -24, 45];
      layers.forEach((layer, index) => {
        if (!layer) return;
        const offset = offsets[index] ?? 12;
        const rotate = rotations[index] ?? 0;
        layer.style.transform = `translate3d(${current.x * offset}px, ${current.y * offset}px, 0) rotate(${rotate}deg)`;
      });

      if (Math.abs(target.x - current.x) > 0.003 || Math.abs(target.y - current.y) > 0.003) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    const handleMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      target.x = (event.clientX / window.innerWidth - 0.5) * 2;
      target.y = (event.clientY / window.innerHeight - 0.5) * 2;
      if (!rafId) rafId = window.requestAnimationFrame(render);
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handleMove);
    };
  }, []);

  return (
    <div className={`${className} pointer-events-none overflow-hidden`}>
      {/* Deep Cyber Mesh */}
      {showGrid && <div className="absolute inset-0 bg-grid-pattern opacity-30" />}

      {/* Primary Ambient Glow Orbs */}
      <div
        ref={(node) => { layersRef.current[0] = node; }}
        style={{ transform: 'translate3d(0,0,0)' }}
        className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-sky-500/10 rounded-full blur-[120px]"
      />
      <div
        ref={(node) => { layersRef.current[1] = node; }}
        style={{ transform: 'translate3d(0,0,0)' }}
        className="absolute bottom-1/4 right-1/4 w-[460px] h-[460px] bg-indigo-600/10 rounded-full blur-[140px]"
      />

      {/* Floating 3D Shards (Igloo-inspired geometric shards) */}
      <div
        ref={(node) => { layersRef.current[2] = node; }}
        style={{ transform: 'translate3d(0,0,0) rotate(18deg)' }}
        className="absolute top-36 left-12 w-28 h-28 rounded-3xl border border-sky-400/20 bg-gradient-to-br from-sky-400/10 to-transparent backdrop-blur-md shadow-[0_0_30px_rgba(56,189,248,0.15)] opacity-60 hidden lg:block"
      />

      <div
        ref={(node) => { layersRef.current[3] = node; }}
        style={{ transform: 'translate3d(0,0,0) rotate(-24deg)' }}
        className="absolute top-1/3 right-16 w-36 h-36 rounded-full border border-indigo-400/20 bg-gradient-to-tr from-indigo-500/10 to-transparent backdrop-blur-md shadow-[0_0_40px_rgba(99,102,241,0.12)] opacity-50 hidden lg:block"
      />

      <div
        ref={(node) => { layersRef.current[4] = node; }}
        style={{ transform: 'translate3d(0,0,0) rotate(45deg)' }}
        className="absolute bottom-40 left-1/3 w-20 h-20 rounded-2xl border border-cyan-400/20 bg-cyan-400/5 backdrop-blur-sm shadow-[0_0_20px_rgba(34,211,238,0.1)] opacity-40 hidden md:block"
      />
    </div>
  );
}
