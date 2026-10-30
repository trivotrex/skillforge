'use client';

import React, { useState, useEffect } from 'react';
import { Sparkles } from 'lucide-react';

const HIGHLIGHTS = [
  { text: 'Hackathon Squads', icon: '🏆', color: 'text-amber-300' },
  { text: 'Campus Startups', icon: '🚀', color: 'text-emerald-300' },
  { text: 'UKM Committees', icon: '🎪', color: 'text-purple-300' },
  { text: 'Student Projects', icon: '💻', color: 'text-sf-accent-soft' },
  { text: 'Design & UI/UX Teams', icon: '🎨', color: 'text-rose-300' },
];

export function RotatingOpportunityBadge() {
  const [index, setIndex] = useState(0);
  const [isFading, setIsFading] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsFading(true);
      setTimeout(() => {
        setIndex((prev) => (prev + 1) % HIGHLIGHTS.length);
        setIsFading(false);
      }, 250);
    }, 2800);

    return () => clearInterval(interval);
  }, []);

  const current = HIGHLIGHTS[index];

  return (
    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sf-action-subtle/70 border border-blue-800/60 text-xs font-semibold shadow-md shadow-blue-950/50 backdrop-blur-sm animate-fade-in-up">
      <Sparkles className="w-3.5 h-3.5 text-sf-accent shrink-0 animate-pulse" />
      <span className="text-slate-300 hidden sm:inline">Recruiting for:</span>
      <span
        className={`font-black flex items-center gap-1.5 transition-all duration-300 ${
          current.color
        } ${isFading ? 'opacity-0 -translate-y-1 scale-95' : 'opacity-100 translate-y-0 scale-100'}`}
      >
        <span>{current.icon}</span>
        <span>{current.text}</span>
      </span>
    </div>
  );
}
