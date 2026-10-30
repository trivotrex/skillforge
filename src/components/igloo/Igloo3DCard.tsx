'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { ProjectWithRoles, RoleNeeded } from '@/types/database';
import { useAuth } from '@/context/AuthContext';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import {
  Sparkles,
  Building2,
  Globe2,
  User,
  ArrowRight,
  Send,
  Flame,
} from 'lucide-react';

interface Igloo3DCardProps {
  project: ProjectWithRoles;
  index: number;
  activeIndex: number;
  stackProgress: number; // 0 to 1 relative to this card's lifecycle
  onApplyRole: (role: RoleNeeded, project: ProjectWithRoles) => void;
}

export function Igloo3DCard({
  project,
  index,
  activeIndex,
  stackProgress,
  onApplyRole,
}: Igloo3DCardProps) {
  const { profile } = useAuth();
  const cardRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  const userSkills = profile?.skill_tags || [];
  const univ = project.university || PRESEEDED_UNIVERSITIES.find((u) => u.id === project.university_id);
  const openRoles = project.roles.filter((r) => r.status === 'Open');

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = cardRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const rx = ((y - rect.height / 2) / (rect.height / 2)) * -10;
    const ry = ((x - rect.width / 2) / (rect.width / 2)) * 10;

    el.style.setProperty('--tilt-x', `${rx}deg`);
    el.style.setProperty('--tilt-y', `${ry}deg`);
    el.style.setProperty('--shine-x', `${(x / rect.width) * 100}%`);
    el.style.setProperty('--shine-y', `${(y / rect.height) * 100}%`);
  };

  const handlePointerEnter = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') setIsHovered(true);
  };
  const handleMouseLeave = () => {
    setIsHovered(false);
    cardRef.current?.style.setProperty('--tilt-x', '0deg');
    cardRef.current?.style.setProperty('--tilt-y', '0deg');
    cardRef.current?.style.setProperty('--shine-x', '50%');
    cardRef.current?.style.setProperty('--shine-y', '50%');
  };

  // Stack positioning calculation based on index relative to activeIndex
  const diff = index - activeIndex;

  let transformStyle = '';
  let opacity = 1;
  let zIndex = 20 - Math.abs(diff);

  if (diff < 0) {
    // Card has been scrolled past (peeled / stacked above in distance)
    const factor = Math.abs(diff);
    transformStyle = `perspective(1200px) translateY(-${factor * 35}px) translateZ(-${factor * 90}px) scale(${1 - factor * 0.08}) rotateX(${factor * 8}deg)`;
    opacity = Math.max(0.15, 1 - factor * 0.4);
    zIndex = 10 - factor;
  } else if (diff === 0) {
    // Currently active card
    const liftRx = isHovered ? 'var(--tilt-x, 0deg)' : '0deg';
    const liftRy = isHovered ? 'var(--tilt-y, 0deg)' : '0deg';
    transformStyle = `perspective(1200px) translateY(${stackProgress * -25}px) scale(${1 - stackProgress * 0.04}) rotateX(${liftRx}) rotateY(${liftRy})`;
    opacity = 1;
    zIndex = 30;
  } else {
    // Cards below waiting in queue
    const factor = diff;
    transformStyle = `perspective(1200px) translateY(${factor * 75}px) translateZ(-${factor * 80}px) scale(${1 - factor * 0.06})`;
    opacity = Math.max(0.2, 0.85 - factor * 0.3);
    zIndex = 20 - factor;
  }

  const categoryColors: Record<string, string> = {
    'Hackathon Team': 'from-rose-500/20 to-orange-500/20 text-rose-300 border-rose-500/30',
    'Campus Startup': 'from-emerald-500/20 to-teal-500/20 text-emerald-300 border-emerald-500/30',
    'Student Project': 'from-blue-500/20 to-indigo-500/20 text-sky-300 border-blue-500/30',
    'Club/UKM': 'from-purple-500/20 to-pink-500/20 text-purple-300 border-purple-500/30',
    'Campus Event': 'from-amber-500/20 to-yellow-500/20 text-amber-300 border-amber-500/30',
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: transformStyle,
        opacity,
        zIndex,
        transition: isHovered && diff === 0
          ? 'transform 0.1s ease-out, opacity 0.4s ease'
          : 'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.4s ease',
      }}
      className="igloo-deck-card absolute inset-0 max-w-2xl mx-auto h-[530px] rounded-[32px] bg-[#0d162a]/95 border border-[#22355a] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85)] p-6 sm:p-8 flex flex-col justify-between overflow-hidden backdrop-blur-xl select-none"
    >
      {/* Specular Interactive Shine Following Mouse */}
      {isHovered && diff === 0 && (
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-300"
          style={{
            background: 'radial-gradient(circle at var(--shine-x, 50%) var(--shine-y, 50%), rgba(56, 189, 248, 0.18) 0%, transparent 60%)',
          }}
        />
      )}

      {/* Top Bar: University & Category */}
      <div className="relative z-10 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {univ && (
              <span className="text-xs font-black px-3 py-1 rounded-full bg-[#162444] text-slate-200 border border-[#2d4373] flex items-center gap-1.5 shadow-sm">
                <Building2 className="w-3.5 h-3.5 text-sky-400" />
                {univ.name} ({univ.short_name})
              </span>
            )}
            {project.is_cross_campus && (
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-sky-950 text-sky-300 border border-sky-700/60 flex items-center gap-1">
                <Globe2 className="w-3.5 h-3.5 text-sky-400" />
                Inter-Campus
              </span>
            )}
            <span
              className={`text-xs font-bold px-3 py-1 rounded-full bg-gradient-to-r border ${
                categoryColors[project.category] || 'text-slate-300 border-slate-700'
              }`}
            >
              {project.category}
            </span>
          </div>

          <span className="text-xs font-mono text-slate-400 font-bold px-2.5 py-1 rounded-xl bg-[#090f1d] border border-[#1b2b48]">
            #{String(index + 1).padStart(2, '0')}
          </span>
        </div>

        {/* Project Title */}
        <div>
          <Link href={`/projects/${project.id}`}>
            <h3 className="text-2xl sm:text-3xl font-black text-white hover:text-sky-400 transition-colors tracking-tight line-clamp-1">
              {project.title}
            </h3>
          </Link>
          <div className="flex items-center gap-2 mt-1.5 text-xs text-slate-400">
            <div className="w-5 h-5 rounded-full bg-blue-600/30 flex items-center justify-center text-[10px] font-bold text-sky-300 border border-blue-500/30">
              <User className="w-3 h-3" />
            </div>
            <span>
              Initiative by <strong className="text-slate-200">{project.creator?.full_name || 'Campus Leader'}</strong>
              {project.creator?.major ? ` • ${project.creator.major}` : ''}
            </span>
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-slate-300 leading-relaxed line-clamp-3 font-normal">
          {project.description}
        </p>
      </div>

      {/* Middle Section: Roles Available in this Deck */}
      <div className="relative z-10 py-3 border-y border-[#1e2f52] space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="font-bold flex items-center gap-1.5 uppercase tracking-wider text-slate-300">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            Open Recruitment Roles ({openRoles.length})
          </span>
          <span className="text-[11px] text-sky-400">Direct Application</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
          {openRoles.map((role) => (
            <div
              key={role.id}
              className="p-2.5 rounded-2xl bg-[#080f1d] border border-[#1b2c4c] hover:border-sky-500/40 transition-colors flex items-center justify-between gap-2"
            >
              <div className="truncate">
                <span className="font-bold text-xs text-white block truncate">
                  {role.role_title}
                </span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {role.required_skills.slice(0, 2).map((s) => (
                    <span
                      key={s}
                      className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-blue-950 text-blue-200 border border-blue-800/40 truncate"
                    >
                      {s}
                    </span>
                  ))}
                  {role.required_skills.length > 2 && (
                    <span className="text-[10px] text-slate-400">
                      +{role.required_skills.length - 2}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onApplyRole(role, project)}
                className="shrink-0 px-2.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold shadow-sm shadow-blue-600/30 transition-transform active:scale-95 cursor-pointer flex items-center gap-1"
              >
                <span>Apply</span>
                <Send className="w-2.5 h-2.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Bar: Action & View More */}
      <div className="relative z-10 flex items-center justify-between pt-2">
        <Link
          href={`/projects/${project.id}`}
          className="text-xs font-extrabold text-sky-400 hover:text-sky-300 flex items-center gap-1 hover:gap-2 transition-all cursor-pointer"
        >
          <span>View Full Post & All Positions</span>
          <ArrowRight className="w-4 h-4" />
        </Link>

        {userSkills.length > 0 && (
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-300">
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            <span className="font-medium text-[11px]">Smart Match Active</span>
          </div>
        )}
      </div>
    </div>
  );
}
