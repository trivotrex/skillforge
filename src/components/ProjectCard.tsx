'use client';

import React from 'react';
import Link from 'next/link';
import { ProjectWithRoles } from '@/types/database';
import { useAuth } from '@/context/AuthContext';
import { SmartMatchBadge } from './SmartMatchBadge';
import { calculateSkillMatch } from '@/lib/matchmaking';
import {
  Calendar,
  User,
  Sparkles,
  ChevronRight,
  Briefcase,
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
    'Student Project': 'bg-indigo-50 text-indigo-700 border-indigo-200',
    'Club/UKM': 'bg-purple-50 text-purple-700 border-purple-200',
    'Campus Event': 'bg-amber-50 text-amber-800 border-amber-200',
  };

  const openRoles = project.roles.filter((r) => r.status === 'Open');
  const filledRoles = project.roles.filter((r) => r.status === 'Filled');

  // Find best match role for logged in student
  let bestMatchRole = openRoles[0] || project.roles[0];
  let highestScore = -1;

  if (userSkills.length > 0 && openRoles.length > 0) {
    openRoles.forEach((role) => {
      const match = calculateSkillMatch(userSkills, role.required_skills);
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

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between overflow-hidden group">
      {/* Top Banner & Metadata */}
      <div className="p-5 sm:p-6 pb-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                categoryStyles[project.category] || 'bg-slate-100 text-slate-700'
              }`}
            >
              {project.category}
            </span>
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                project.status === 'Open'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {project.status === 'Open' ? '● Recruiting' : 'Closed'}
            </span>
          </div>

          <span className="text-xs text-slate-600 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            {formattedDate}
          </span>
        </div>

        {/* Project Title */}
        <Link href={`/projects/${project.id}`}>
          <h3 className="text-lg sm:text-xl font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1">
            {project.title}
          </h3>
        </Link>

        {/* Creator Info */}
        <div className="flex items-center gap-2 mt-1.5 text-xs text-slate-600">
          <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-600">
            <User className="w-3 h-3" />
          </div>
          <span>
            {project.creator?.full_name || 'Campus Student'}
            {project.creator?.major ? ` • ${project.creator.major}` : ''}
          </span>
        </div>

        {/* Description Excerpt */}
        <p className="mt-3 text-sm text-slate-600 line-clamp-2 leading-relaxed">
          {project.description}
        </p>

        {/* Best Match Highlight if user is logged in */}
        {userSkills.length > 0 && highestScore >= 0 && openRoles.length > 0 && (
          <div className="mt-4 p-2.5 rounded-xl bg-gradient-to-r from-indigo-50/70 to-sky-50/70 border border-indigo-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-700 truncate">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span className="font-semibold text-slate-900 truncate">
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
        <div className="mt-4 pt-4 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            <span className="flex items-center gap-1">
              <Briefcase className="w-3.5 h-3.5" />
              Open Positions ({openRoles.length})
            </span>
            {filledRoles.length > 0 && (
              <span className="text-slate-600 font-normal">
                {filledRoles.length} filled
              </span>
            )}
          </div>

          <div className="space-y-2">
            {project.roles.slice(0, 3).map((role) => (
              <div
                key={role.id}
                className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {role.role_title}
                    </span>
                    {role.status === 'Filled' && (
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-200 text-slate-600">
                        Filled
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {role.required_skills.map((skill) => (
                      <span
                        key={skill}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-white text-slate-600 border border-slate-200 font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {role.status === 'Open' && userSkills.length > 0 && (
                  <div className="shrink-0">
                    <SmartMatchBadge
                      userSkills={userSkills}
                      requiredSkills={role.required_skills}
                      compact
                    />
                  </div>
                )}
              </div>
            ))}

            {project.roles.length > 3 && (
              <p className="text-xs text-slate-600 italic">
                + {project.roles.length - 3} more open roles inside
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Card Footer Action */}
      <div className="p-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between">
        <span className="text-xs text-slate-600">
          {project.roles.length} total position{project.roles.length === 1 ? '' : 's'}
        </span>
        <Link
          href={`/projects/${project.id}`}
          className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
        >
          View Roles & Apply
          <ChevronRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
