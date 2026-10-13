'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { ProjectWithRoles } from '@/types/database';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { ProjectCard } from '@/components/ProjectCard';
import { calculateSkillMatch, POPULAR_CAMPUS_SKILLS } from '@/lib/matchmaking';
import {
  Search,
  PlusCircle,
  Sparkles,
  Compass,
  Filter,
  X,
} from 'lucide-react';

export default function BountyBoardPage() {
  const { profile } = useAuth();
  const [projects, setProjects] = useState<ProjectWithRoles[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedSkill, setSelectedSkill] = useState<string>('All');
  const [onlyMyMatches, setOnlyMyMatches] = useState(false);

  const loadProjects = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await dataService.getProjects();
      setProjects(data);
    } catch (err) {
      console.error('Failed to load projects', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const userSkills = useMemo(() => profile?.skill_tags || [], [profile?.skill_tags]);

  // Filter and search logic
  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      // Search query filter (title, description, role titles, required skills)
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = project.title.toLowerCase().includes(query);
        const matchesDesc = project.description.toLowerCase().includes(query);
        const matchesRole = project.roles.some((r) =>
          r.role_title.toLowerCase().includes(query)
        );
        const matchesSkill = project.roles.some((r) =>
          r.required_skills.some((s) => s.toLowerCase().includes(query))
        );
        if (!matchesTitle && !matchesDesc && !matchesRole && !matchesSkill) {
          return false;
        }
      }

      // Category filter
      if (selectedCategory !== 'All' && project.category !== selectedCategory) {
        return false;
      }

      // Skill filter
      if (selectedSkill !== 'All') {
        const hasSkill = project.roles.some((r) =>
          r.required_skills.some(
            (s) => s.toLowerCase() === selectedSkill.toLowerCase()
          )
        );
        if (!hasSkill) return false;
      }

      // "Only matching my skills" filter
      if (onlyMyMatches && userSkills.length > 0) {
        const hasMatch = project.roles.some((r) => {
          if (r.status !== 'Open') return false;
          const match = calculateSkillMatch(userSkills, r.required_skills);
          return match.scorePercentage > 0;
        });
        if (!hasMatch) return false;
      }

      return true;
    });
  }, [projects, searchQuery, selectedCategory, selectedSkill, onlyMyMatches, userSkills]);

  // Overall statistics
  const totalOpenRoles = useMemo(() => {
    return projects.reduce(
      (acc, p) => acc + p.roles.filter((r) => r.status === 'Open').length,
      0
    );
  }, [projects]);

  const categories = ['All', 'Student Project', 'Club/UKM', 'Campus Event'];

  return (
    <div className="flex-1 pb-16">
      {/* Hero & Announcement Header */}
      <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/60 via-slate-50/40 to-white pt-10 pb-12 border-b border-slate-200">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-100/80 text-indigo-700 text-xs font-semibold mb-3 border border-indigo-200">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Internal Campus Talent & Recruitment Network</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
                Find your dream campus project or assemble your team.
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                Connect with student-led initiatives, UKM committees, and hackathon teams.
                Our <span className="font-semibold text-slate-800">Smart Match</span> algorithm pairs your verified skills with open positions.
              </p>
            </div>

            {/* Quick Metrics & Call to Action */}
            <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
              <Link
                href="/projects/create"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-lg shadow-indigo-200 transition-all hover:scale-[1.02]"
              >
                <PlusCircle className="w-4 h-4" />
                Post Project / Oprec
              </Link>
              <div className="flex items-center gap-4 px-4 py-2.5 rounded-xl bg-white border border-slate-200 shadow-sm text-xs text-slate-600">
                <div>
                  <span className="font-extrabold text-slate-900 block text-base leading-none">
                    {projects.length}
                  </span>
                  <span>Active Posts</span>
                </div>
                <div className="h-6 w-px bg-slate-200" />
                <div>
                  <span className="font-extrabold text-indigo-600 block text-base leading-none">
                    {totalOpenRoles}
                  </span>
                  <span>Open Roles</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Filter & Feed Container */}
      <section className="container mx-auto px-4 max-w-6xl mt-8">
        {/* Search & Filter Bar */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4 mb-8">
          {/* Search Row */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by project name, role title (e.g. Frontend, Designer), or required skill..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 placeholder:text-slate-600"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Skill Selector Filter */}
            <div className="w-full sm:w-64">
              <select
                aria-label="Filter projects by required skill"
                value={selectedSkill}
                onChange={(e) => setSelectedSkill(e.target.value)}
                className="w-full py-2.5 px-3 text-sm rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="All">All Required Skills</option>
                {POPULAR_CAMPUS_SKILLS.map((skill) => (
                  <option key={skill} value={skill}>
                    {skill}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Category Tabs & Toggle Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-slate-100">
            {/* Category Pill Filters */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-600 mr-1 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" />
                Category:
              </span>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    selectedCategory === cat
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Smart Match Personalized Toggle */}
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={onlyMyMatches}
                  onChange={(e) => setOnlyMyMatches(e.target.checked)}
                  disabled={userSkills.length === 0}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                />
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                  Only roles matching my skills
                </span>
              </label>
              {userSkills.length === 0 && (
                <Link
                  href="/onboarding"
                  className="text-[11px] text-indigo-600 underline font-medium"
                >
                  (Set skills)
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Results Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-slate-700 flex items-center gap-2">
            <span>Bounty Board Posts</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
              {filteredProjects.length}
            </span>
          </h2>
          {(selectedCategory !== 'All' || selectedSkill !== 'All' || searchQuery || onlyMyMatches) && (
            <button
              onClick={() => {
                setSelectedCategory('All');
                setSelectedSkill('All');
                setSearchQuery('');
                setOnlyMyMatches(false);
              }}
              className="text-xs text-indigo-600 hover:underline font-medium"
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Content Loading Skeleton or Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-64 rounded-2xl bg-white border border-slate-200 p-6 animate-pulse space-y-4"
              >
                <div className="flex justify-between">
                  <div className="h-5 w-24 bg-slate-200 rounded-full" />
                  <div className="h-4 w-16 bg-slate-200 rounded" />
                </div>
                <div className="h-6 w-3/4 bg-slate-200 rounded" />
                <div className="h-12 w-full bg-slate-100 rounded" />
                <div className="h-16 w-full bg-slate-100 rounded-xl" />
              </div>
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          /* Empty State */
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center max-w-lg mx-auto space-y-4">
            <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
              <Compass className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                No matching recruitment posts found
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Try adjusting your search keywords, clear skill filters, or post the first recruitment opportunity yourself!
              </p>
            </div>
            <div className="pt-2">
              <Link
                href="/projects/create"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-md shadow-indigo-100 hover:bg-indigo-700"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Post New Project
              </Link>
            </div>
          </div>
        ) : (
          /* Projects Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredProjects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
