'use client';

import React from 'react';
import Link from 'next/link';
import { ProjectWithRoles } from '@/types/database';
import { useAuth } from '@/context/AuthContext';
import { SmartMatchBadge } from './SmartMatchBadge';
import { calculateSkillMatch } from '@/lib/matchmaking';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import {
  Calendar,
  User,
  Sparkles,
  ChevronRight,
  Briefcase,
  Globe2,
  Building2,
} from 'lucide-react';

interface ProjectCardProps {
  project: ProjectWithRoles;
  onApplyRole?: (roleId: string) => void;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const { profile } = useAuth();
  const userSkills = profile?.skill_tags || [];

  // Determine category badge styling
  const categoryStyles: Record<string, string> = {
    'Student Project': 'bg-blue-950/80 text-blue-300 border-blue-800/60',
    'Club/UKM': 'bg-purple-950/80 text-purple-300 border-purple-800/60',
    'Campus Event': 'bg-amber-950/80 text-amber-300 border-amber-800/60',
    'Hackathon Team': 'bg-rose-950/80 text-rose-300 border-rose-800/60',
    'Campus Startup': 'bg-emerald-950/80 text-emerald-300 border-emerald-800/60',
  };

  const openRoles = project.roles.filter((r) => r.status === 'Open');
  const filledRoles = project.roles.filter((r) => r.status === 'Filled');

  // Find best match role for logged in student
  let bestMatchRole = openRoles[0] || project.roles[0];
  let highestScore = -1;

  if (userSkills.length > 0 && openRoles.length > 0) {
    openRoles.forEach((role) => {
      const match = calculateSkillMatch(userSkills, role.required_skills, profile?.major, role.role_title);
      if (match.scorePercentage > highestScore) {
        highestScore = match.scorePercentage;
        bestMatchRole = role;
      }
    });
  }

  const formattedDate = new Date(project.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  const univ = project.university || PRESEEDED_UNIVERSITIES.find((u) => u.id === project.university_id);

  return (
    <div className="bg-[#0f172a] rounded-3xl border border-[#1e2d4a] hover:border-sky-400/60 hover:shadow-2xl hover:shadow-sky-500/15 hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between overflow-hidden group">
      {/* Top Banner & Metadata */}
      <div className="p-5 sm:p-6 pb-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {/* University Tag */}
            {univ && (
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#16223e] text-slate-200 border border-[#25375c] flex items-center gap-1">
                <Building2 className="w-3 h-3 text-sky-400" />
                {univ.short_name}
              </span>
            )}

            {/* Cross Campus Badge */}
            {project.is_cross_campus && (
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-sky-950 text-sky-300 border border-sky-800/60 flex items-center gap-1">
                <Globe2 className="w-3 h-3 text-sky-400" />
                Inter-Univ
              </span>
            )}

            <span
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                categoryStyles[project.category] || 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {project.category}
            </span>
          </div>

          <span className="text-xs text-slate-400 flex items-center gap-1 shrink-0">
            <Calendar className="w-3.5 h-3.5" />
            {formattedDate}
          </span>
        </div>

        {/* Project Title */}
        <Link href={`/projects/${project.id}`}>
          <h3 className="text-lg sm:text-xl font-extrabold text-white group-hover:text-sky-400 transition-colors line-clamp-1">
            {project.title}
          </h3>
        </Link>

        {/* Creator Info */}
        <div className="flex items-center gap-2 mt-1.5 text-xs text-slate-400">
          <div className="w-5 h-5 rounded-full bg-[#1e2d4a] flex items-center justify-center text-[10px] font-bold text-slate-300">
            <User className="w-3 h-3" />
          </div>
          <span>
            {project.creator?.full_name || 'Campus Student'}
            {project.creator?.major ? ` • ${project.creator.major}` : ''}
          </span>
        </div>

        {/* Description Excerpt */}
        <p className="mt-3 text-xs sm:text-sm text-slate-300 line-clamp-2 leading-relaxed font-normal">
          {project.description}
        </p>

        {/* Best Match Highlight if user has skills */}
        {userSkills.length > 0 && highestScore >= 0 && openRoles.length > 0 && (
          <div className="mt-4 p-2.5 rounded-2xl bg-gradient-to-r from-blue-950/60 to-indigo-950/60 border border-blue-800/50 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-200 truncate">
              <Sparkles className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="font-semibold text-white truncate">
                Best fit: {bestMatchRole?.role_title}
              </span>
            </div>
            <SmartMatchBadge
              userSkills={userSkills}
              requiredSkills={bestMatchRole?.required_skills || []}
              compact
            />
          </div>
        )}

        {/* Roles Needed List */}
        <div className="mt-4 pt-4 border-t border-[#1e2d4a]">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            <span className="flex items-center gap-1">
              <Briefcase className="w-3.5 h-3.5 text-sky-400" />
              Open Positions ({openRoles.length})
            </span>
            {filledRoles.length > 0 && (
              <span className="text-slate-500 font-normal">
                {filledRoles.length} filled
              </span>
            )}
          </div>

          <div className="space-y-2">
            {project.roles.slice(0, 3).map((role) => (
              <div
                key={role.id}
                className="p-2.5 rounded-xl bg-[#0c1427] border border-[#1e2d4a] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">{role.role_title}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded font-semibold ${
                        role.status === 'Open'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/60'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}
                    >
                      {role.status}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {role.required_skills.map((skill) => (
                      <span
                        key={skill}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-[#16223e] text-slate-300 border border-[#24375b]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {userSkills.length > 0 && role.status === 'Open' && (
                  <SmartMatchBadge
                    userSkills={userSkills}
                    requiredSkills={role.required_skills}
                    compact
                  />
                )}
              </div>
            ))}
            {project.roles.length > 3 && (
              <p className="text-[11px] text-slate-400 text-center pt-1 font-medium">
                +{project.roles.length - 3} more open role{project.roles.length - 3 > 1 ? 's' : ''}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Footer / CTA Link */}
      <div className="p-4 bg-[#0a1020] border-t border-[#1e2d4a] flex items-center justify-between text-xs">
        <span className="text-slate-400 font-medium">
          {openRoles.length} open position{openRoles.length === 1 ? '' : 's'}
        </span>
        <Link
          href={`/projects/${project.id}`}
          className="inline-flex items-center gap-1 font-bold text-sky-400 hover:text-sky-300 transition-colors"
        >
          View & Apply
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
