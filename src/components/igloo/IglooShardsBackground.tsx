'use client';

import React, { useEffect, useState } from 'react';

export function IglooShardsBackground() {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const handleMove = (e: MouseEvent) => {
      const normalizedX = (e.clientX / window.innerWidth - 0.5) * 2;
      const normalizedY = (e.clientY / window.innerHeight - 0.5) * 2;
      setMousePos({ x: normalizedX, y: normalizedY });
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {/* Deep Cyber Mesh */}
      <div className="absolute inset-0 bg-grid-pattern opacity-30" />

      {/* Primary Ambient Glow Orbs */}
      <div
        style={{
          transform: `translate3d(${mousePos.x * 25}px, ${mousePos.y * 25}px, 0)`,
          transition: 'transform 0.4s ease-out',
        }}
        className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-sky-500/10 rounded-full blur-[120px]"
      />
      <div
        style={{
          transform: `translate3d(${mousePos.x * -35}px, ${mousePos.y * -35}px, 0)`,
          transition: 'transform 0.4s ease-out',
        }}
        className="absolute bottom-1/4 right-1/4 w-[460px] h-[460px] bg-indigo-600/10 rounded-full blur-[140px]"
      />

      {/* Floating 3D Shards (Igloo-inspired geometric shards) */}
      <div
        style={{
          transform: `translate3d(${mousePos.x * -18}px, ${mousePos.y * -18}px, 0) rotate(18deg)`,
          transition: 'transform 0.25s ease-out',
        }}
        className="absolute top-36 left-12 w-28 h-28 rounded-3xl border border-sky-400/20 bg-gradient-to-br from-sky-400/10 to-transparent backdrop-blur-md shadow-[0_0_30px_rgba(56,189,248,0.15)] opacity-60 hidden lg:block"
      />

      <div
        style={{
          transform: `translate3d(${mousePos.x * 28}px, ${mousePos.y * 28}px, 0) rotate(-24deg)`,
          transition: 'transform 0.3s ease-out',
        }}
        className="absolute top-1/3 right-16 w-36 h-36 rounded-full border border-indigo-400/20 bg-gradient-to-tr from-indigo-500/10 to-transparent backdrop-blur-md shadow-[0_0_40px_rgba(99,102,241,0.12)] opacity-50 hidden lg:block"
      />

      <div
        style={{
          transform: `translate3d(${mousePos.x * -12}px, ${mousePos.y * -12}px, 0) rotate(45deg)`,
          transition: 'transform 0.2s ease-out',
        }}
        className="absolute bottom-40 left-1/3 w-20 h-20 rounded-2xl border border-cyan-400/20 bg-cyan-400/5 backdrop-blur-sm shadow-[0_0_20px_rgba(34,211,238,0.1)] opacity-40 hidden md:block"
      />
    </div>
  );
}
