'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { dataService } from '@/lib/supabaseClient';
import { ProjectWithRoles } from '@/types/database';
import { IglooShardsBackground } from '@/components/igloo/IglooShardsBackground';
import { IglooDeckShowcase } from '@/components/igloo/IglooDeckShowcase';
import { MagneticButton } from '@/components/igloo/MagneticButton';
import { useKineticScroll } from '@/hooks/useKineticScroll';
import {
  Sparkles,
  Layers,
  ArrowDown,
  ArrowRight,
  Gauge,
  Activity,
  Compass,
  Zap,
  ShieldCheck,
  RotateCcw,
  Boxes,
} from 'lucide-react';

export default function IglooTestScrollPage() {
  const [projects, setProjects] = useState<ProjectWithRoles[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { scrollProgress, velocity } = useKineticScroll();

  const loadProjects = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await dataService.getProjects();
      setProjects(data);
    } catch (err) {
      console.error('Failed to load projects for test deck:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const scrollToDeck = () => {
    const el = document.getElementById('deck-anchor');
    if (el) {
      el.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    }
  };

  return (
    <div className="kinetic-prototype relative min-h-screen bg-[#070b14] text-slate-100 overflow-x-hidden selection:bg-sky-500/30 selection:text-sky-200">
      {/* Dynamic 3D Shards & Lighting Atmosphere */}
      <IglooShardsBackground />

      {/* Top Test Prototype Banner */}
      <div className="relative z-50 bg-gradient-to-r from-sky-950/90 via-indigo-950/90 to-purple-950/90 border-b border-sky-500/20 backdrop-blur-md px-4 py-2.5 text-xs">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500"></span>
            </span>
            <span className="font-mono text-sky-300 font-semibold uppercase tracking-wider">
              🧪 Igloo.inc Scroll Playground
            </span>
            <span className="hidden sm:inline text-slate-400">|</span>
            <span className="hidden sm:inline text-slate-300">
              Isolated Test Route &bull; Main site unaffected
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors underline-offset-4 hover:underline"
            >
              <span>Back to Live Board</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Floating Kinetic HUD Telemetry Bar (Pinned bottom-right) */}
      <div className="fixed bottom-6 right-6 z-40 hidden md:flex items-center gap-3 px-4 py-2.5 rounded-full bg-[#0d1527]/80 backdrop-blur-xl border border-sky-500/20 shadow-2xl text-xs font-mono">
        <div className="flex items-center gap-2 text-sky-400">
          <Activity className="w-3.5 h-3.5 animate-pulse" />
          <span className="text-slate-400">Velocity:</span>
          <span className="font-semibold text-sky-300">{(velocity * 10).toFixed(1)} px/ms</span>
        </div>
        <div className="h-3 w-px bg-slate-700/60" />
        <div className="flex items-center gap-2 text-indigo-300">
          <Gauge className="w-3.5 h-3.5" />
          <span className="text-slate-400">Depth:</span>
          <span className="font-semibold text-indigo-300">{Math.round(scrollProgress * 100)}%</span>
        </div>
      </div>

      {/* HERO SECTION: Igloo.inc Minimal Kinetic Typography */}
      <section className="relative z-10 pt-24 pb-20 md:pt-36 md:pb-28 px-4 sm:px-6 max-w-7xl mx-auto flex flex-col items-center text-center">
        {/* Kinetic Pill Tag */}
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-sky-500/10 border border-sky-400/25 backdrop-blur-md mb-8 hover:border-sky-400/40 transition-all duration-300">
          <Sparkles className="w-4 h-4 text-sky-400 animate-spin-slow" />
          <span className="text-xs font-medium tracking-wide text-sky-200 uppercase">
            3D Card Peeling &bull; Specular Cursor Reflection &bull; Kinetic Physics
          </span>
        </div>

        {/* Headline with layered glow */}
        <h1 className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tight text-white max-w-5xl leading-[1.05] sm:leading-[1.08] mb-8">
          The Next-Gen <br className="hidden sm:block" />
          <span className="bg-gradient-to-r from-sky-400 via-cyan-300 to-indigo-400 bg-clip-text text-transparent">
            Campus Network.
          </span>
        </h1>

        <p className="max-w-2xl text-base sm:text-lg md:text-xl text-slate-300 font-light leading-relaxed mb-12">
          Experience student project recruitment reinvented. Kinetic momentum, 3D stacked decks, and real-time role matching built for universities.
        </p>

        {/* Magnetic Interactive Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
          <MagneticButton
            strength={32}
            onClick={scrollToDeck}
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-semibold text-sm tracking-wide shadow-[0_0_35px_rgba(56,189,248,0.35)] hover:shadow-[0_0_45px_rgba(56,189,248,0.5)] transition-all duration-300 flex items-center justify-center gap-3 border border-sky-300/30"
          >
            <span>Explore 3D Project Deck</span>
            <ArrowDown className="w-4 h-4 animate-bounce" />
          </MagneticButton>

          <Link href="/">
            <MagneticButton
              strength={24}
              className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-slate-900/80 hover:bg-slate-800/90 text-slate-200 hover:text-white font-medium text-sm border border-slate-700/60 hover:border-slate-500/60 backdrop-blur-md transition-all duration-300 flex items-center justify-center gap-2"
            >
              <span>Classic Board View</span>
              <RotateCcw className="w-4 h-4 text-slate-400" />
            </MagneticButton>
          </Link>
        </div>

        {/* Scroll Indicator Prompt */}
        <div className="mt-20 flex flex-col items-center gap-3 text-slate-500 text-xs font-mono tracking-widest uppercase animate-pulse">
          <span>Scroll down to peel cards</span>
          <div className="w-5 h-8 rounded-full border border-slate-600 flex items-start justify-center p-1">
            <div className="w-1.5 h-2 rounded-full bg-sky-400 animate-bounce" />
          </div>
        </div>
      </section>

      {/* Anchor for Smooth Scroll */}
      <div id="deck-anchor" className="h-8" />

      {/* 3D KINETIC CARD DECK SHOWCASE */}
      <section className="relative z-20">
        {isLoading ? (
          <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
            <div className="w-12 h-12 rounded-full border-2 border-sky-400 border-t-transparent animate-spin" />
            <p className="text-sm font-mono text-slate-400">Loading campus projects deck...</p>
          </div>
        ) : projects.length === 0 ? (
          <div className="max-w-xl mx-auto my-20 p-8 rounded-2xl bg-[#0f172a]/70 border border-slate-800 text-center">
            <Boxes className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">No projects found in database</h3>
            <p className="text-sm text-slate-400 mb-6">Create a project post first to see it rendered in the 3D deck.</p>
            <Link
              href="/post-project"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-sm font-medium transition-colors"
            >
              <span>Create Project Post</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <IglooDeckShowcase
            projects={projects}
            onProjectUpdated={loadProjects}
          />
        )}
      </section>

      {/* EXPERIMENTAL ARCHITECTURE EXPLAINER */}
      <section className="relative z-10 py-24 px-4 sm:px-6 max-w-7xl mx-auto border-t border-slate-800/80">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-mono uppercase tracking-wider mb-4">
            <Zap className="w-3.5 h-3.5" />
            Engineering Breakdown
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight mb-4">
            How The Igloo Kinetic Deck Operates
          </h2>
          <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
            Inspired by the award-winning <span className="text-sky-300 font-medium">igloo.inc</span> visual experience, engineered from scratch with zero heavy peer dependencies on React 19.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-[#0d1527]/70 border border-slate-800/80 backdrop-blur-md hover:border-sky-500/30 transition-all duration-300">
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-400/20 flex items-center justify-center text-sky-400 mb-4">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">3D Perspective Deck Peeling</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Cards utilize CSS <code className="text-sky-300">perspective(1400px)</code> and transform matrices with dynamic <code className="text-sky-300">rotateX</code>, <code className="text-sky-300">translateZ</code>, and <code className="text-sky-300">scale</code> calculated from viewport scroll progress.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#0d1527]/70 border border-slate-800/80 backdrop-blur-md hover:border-indigo-500/30 transition-all duration-300">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-400/20 flex items-center justify-center text-indigo-400 mb-4">
              <Compass className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Specular Cursor Reflection</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Hovering over any card calculates the exact relative mouse coordinates, casting an organic radial sheen and smooth physics tilt for physical tactile feedback.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#0d1527]/70 border border-slate-800/80 backdrop-blur-md hover:border-purple-500/30 transition-all duration-300">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-400/20 flex items-center justify-center text-purple-400 mb-4">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Full Production Interoperability</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Not just a mockup: click any open role on the cards to trigger the live recruitment modal, complete with candidate portfolio links and Supabase applications database writes.
            </p>
          </div>
        </div>

        {/* Final CTA */}
        <div className="mt-16 text-center">
          <Link href="/">
            <button className="px-6 py-3 rounded-xl bg-slate-800/90 hover:bg-slate-700/90 text-slate-200 hover:text-white font-medium text-sm border border-slate-700 transition-all">
              &larr; Return to SkillForge Main Bulletin
            </button>
          </Link>
        </div>
      </section>
    </div>
  );
}
