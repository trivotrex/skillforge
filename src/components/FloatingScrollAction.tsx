'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { PlusCircle, ArrowUp, Sparkles } from 'lucide-react';

export function FloatingScrollAction() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Show when scrolled down past 280px
      if (window.scrollY > 280) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  if (!isVisible) return null;

  return (
    <aside aria-label="Quick Actions" className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 animate-pop-in">
      {/* Quick Scroll To Top Button */}
      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Scroll to top"
        className="w-11 h-11 rounded-2xl bg-sf-surface/90 backdrop-blur-md border border-sf-border hover:border-sky-500/60 text-slate-300 hover:text-white flex items-center justify-center shadow-xl shadow-black/40 hover:scale-105 transition-all cursor-pointer group"
      >
        <ArrowUp className="w-5 h-5 group-hover:-translate-y-0.5 transition-transform" />
      </button>

      {/* Floating Pop-Out Post Oprec Button */}
      <Link
        href="/projects/create"
        className="group relative flex items-center gap-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 text-white font-extrabold text-xs sm:text-sm shadow-xl shadow-blue-600/35 hover:shadow-sky-500/50 hover:scale-[1.03] active:scale-[0.98] transition-all border border-blue-400/40"
      >
        {/* Pulsing beacon glow effect */}
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-beacon absolute inline-flex h-full w-full rounded-full bg-sky-300 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-sky-200"></span>
        </span>

        <PlusCircle className="w-4 h-4 text-sky-200 group-hover:rotate-90 transition-transform duration-300" />
        <span className="tracking-tight">Post Oprec</span>

        <span className="hidden sm:inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-white/20 text-white/90 font-bold ml-0.5">
          <Sparkles className="w-2.5 h-2.5 text-yellow-300" />
          Live
        </span>
      </Link>
    </aside>
  );
}
