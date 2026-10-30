'use client';

import React, { useRef, useState, useEffect } from 'react';
import { ProjectWithRoles, RoleNeeded } from '@/types/database';
import { Igloo3DCard } from './Igloo3DCard';
import { RoleApplyModal } from '@/components/RoleApplyModal';
import { Layers, ChevronUp, ChevronDown } from 'lucide-react';

interface IglooDeckShowcaseProps {
  projects: ProjectWithRoles[];
  onProjectUpdated?: () => void;
}

export function IglooDeckShowcase({ projects, onProjectUpdated }: IglooDeckShowcaseProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollFrameRef = useRef<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [stackProgress, setStackProgress] = useState(0);

  // Apply modal state
  const [selectedRole, setSelectedRole] = useState<RoleNeeded | null>(null);
  const [selectedProject, setSelectedProject] = useState<ProjectWithRoles | null>(null);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);

  const displayProjects = projects.slice(0, 7); // Focus on top featured oprecs for the deck
  const count = displayProjects.length;

  useEffect(() => {
    const handleScroll = () => {
      if (scrollFrameRef.current !== null) return;

      scrollFrameRef.current = window.requestAnimationFrame(() => {
        scrollFrameRef.current = null;
      const el = containerRef.current;
      if (!el || count === 0) return;

      const rect = el.getBoundingClientRect();
      const totalDist = el.offsetHeight - window.innerHeight;
      if (totalDist <= 0) return;

      // Current scrolled distance inside container
      const currentScrolled = -rect.top;
      const progress = Math.min(1, Math.max(0, currentScrolled / totalDist));

      // Calculate active card index (0 to count - 1)
      const rawIndex = progress * (count - 1);
      const newActive = Math.min(count - 1, Math.floor(rawIndex));
      const partial = rawIndex - newActive;

      setActiveIndex(newActive);
      setStackProgress(partial);
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (scrollFrameRef.current !== null) cancelAnimationFrame(scrollFrameRef.current);
    };
  }, [count]);

  const handleApplyRole = (role: RoleNeeded, project: ProjectWithRoles) => {
    setSelectedRole(role);
    setSelectedProject(project);
    setIsApplyModalOpen(true);
  };

  const jumpToCard = (idx: number) => {
    const el = containerRef.current;
    if (!el || count <= 1) return;

    const totalDist = el.offsetHeight - window.innerHeight;
    const targetProgress = idx / (count - 1);
    const targetScrollY = el.offsetTop + targetProgress * totalDist;

    window.scrollTo({
      top: targetScrollY,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  };

  if (count === 0) return null;

  return (
    <div
      ref={containerRef}
      style={{
        height: `${Math.max(250, count * 85)}vh`,
      }}
      className="igloo-deck-container relative w-full"
    >
      {/* Pinned Sticky 3D Deck Viewport */}
      <div className="igloo-deck-viewport sticky top-20 h-[85vh] flex flex-col justify-center items-center overflow-hidden">
        {/* Subtle Section Header */}
        <div className="mb-4 text-center space-y-1 relative z-20">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-950/80 border border-blue-700/50 text-[11px] font-extrabold text-sky-300 uppercase tracking-widest shadow-sm">
            <Layers className="w-3.5 h-3.5 text-sky-400" />
            <span>3D Layered Oprec Deck</span>
          </div>
          <p className="text-xs text-slate-400">
            Scroll down to peel and stack featured campus recruitments
          </p>
        </div>

        {/* 3D Cards Stack Container */}
        <div className="igloo-deck-cards relative w-full max-w-2xl h-[530px] mx-auto px-4">
          {displayProjects.map((proj, idx) => (
            <Igloo3DCard
              key={proj.id}
              project={proj}
              index={idx}
              activeIndex={activeIndex}
              stackProgress={stackProgress}
              onApplyRole={handleApplyRole}
            />
          ))}
        </div>

        {/* Interactive Kinetic Deck HUD Controller */}
        <div className="mt-6 relative z-30 flex items-center gap-4 px-5 py-2.5 rounded-2xl bg-[#091122]/90 border border-[#1d2f52] backdrop-blur-md shadow-2xl">
          <button
            type="button"
            disabled={activeIndex === 0}
            onClick={() => jumpToCard(Math.max(0, activeIndex - 1))}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-[#16233f] disabled:opacity-30 transition-colors cursor-pointer"
            aria-label="Previous card"
          >
            <ChevronUp className="w-4 h-4" />
          </button>

          {/* Stepper Dots */}
          <div className="flex items-center gap-1.5">
            {displayProjects.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => jumpToCard(i)}
                className={`transition-all duration-300 rounded-full cursor-pointer ${
                  i === activeIndex
                    ? 'w-6 h-2 bg-gradient-to-r from-sky-400 to-blue-500 shadow-[0_0_10px_rgba(56,189,248,0.8)]'
                    : 'w-2 h-2 bg-slate-700 hover:bg-slate-500'
                }`}
                aria-label={`Jump to card ${i + 1}`}
              />
            ))}
          </div>

          <button
            type="button"
            disabled={activeIndex === count - 1}
            onClick={() => jumpToCard(Math.min(count - 1, activeIndex + 1))}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-[#16233f] disabled:opacity-30 transition-colors cursor-pointer"
            aria-label="Next card"
          >
            <ChevronDown className="w-4 h-4" />
          </button>

          <div className="h-4 w-px bg-slate-700" />

          <span className="text-xs font-mono font-bold text-slate-300">
            {String(activeIndex + 1).padStart(2, '0')}{' '}
            <span className="text-slate-500">/</span> {String(count).padStart(2, '0')}
          </span>
        </div>
      </div>

      {/* Role Apply Modal for Direct In-Deck Application */}
      <RoleApplyModal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
        role={selectedRole}
        project={selectedProject}
        onSuccess={() => {
          setIsApplyModalOpen(false);
          if (onProjectUpdated) onProjectUpdated();
        }}
      />
    </div>
  );
}
