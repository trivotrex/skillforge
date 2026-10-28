'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { ProjectWithRoles } from '@/types/database';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { ProjectCard } from '@/components/ProjectCard';
import { calculateSkillMatch, POPULAR_CAMPUS_SKILLS } from '@/lib/matchmaking';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import {
  Search,
  PlusCircle,
  Sparkles,
  Compass,
  Filter,
  X,
  Building2,
  Globe2,
  Users,
  ArrowRight,
} from 'lucide-react';

export default function BountyBoardPage() {
  const { profile } = useAuth();
  const [projects, setProjects] = useState<ProjectWithRoles[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCampusScope, setSelectedCampusScope] = useState<'my-campus' | 'cross-campus' | 'all'>('my-campus');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedSkill, setSelectedSkill] = useState<string>('All');
  const [onlyMyMatches, setOnlyMyMatches] = useState(false);

  const userUnivId = profile?.university_id || 'univ-ui';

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
      // 1. Campus Scoping Filter
      if (selectedCampusScope === 'my-campus') {
        // Scoped to student's own campus, but also include cross-campus hackathons hosted by or open to all
        if (project.university_id && project.university_id !== userUnivId && !project.is_cross_campus) {
          return false;
        }
      } else if (selectedCampusScope === 'cross-campus') {
        if (!project.is_cross_campus) {
          return false;
        }
      }

      // 2. Search query filter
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

      // 3. Category filter
      if (selectedCategory !== 'All' && project.category !== selectedCategory) {
        return false;
      }

      // 4. Skill filter
      if (selectedSkill !== 'All') {
        const hasSkill = project.roles.some((r) =>
          r.required_skills.some(
            (s) => s.toLowerCase() === selectedSkill.toLowerCase()
          )
        );
        if (!hasSkill) return false;
      }

      // 5. "Only matching my skills" filter
      if (onlyMyMatches && userSkills.length > 0) {
        const hasMatch = project.roles.some((r) => {
          if (r.status !== 'Open') return false;
          const match = calculateSkillMatch(userSkills, r.required_skills);
          return match.scorePercentage >= 35;
        });
        if (!hasMatch) return false;
      }

      return true;
    });
  }, [projects, selectedCampusScope, userUnivId, searchQuery, selectedCategory, selectedSkill, onlyMyMatches, userSkills]);

  // Overall statistics
  const totalOpenRoles = useMemo(() => {
    return projects.reduce(
      (acc, p) => acc + p.roles.filter((r) => r.status === 'Open').length,
      0
    );
  }, [projects]);

  const categories = [
    'All',
    'Hackathon Team',
    'Student Project',
    'Club/UKM',
    'Campus Event',
    'Campus Startup',
  ];

  return (
    <div className="flex-1 pb-16">
      {/* Hero & Announcement Header */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-100/80 via-indigo-50/20 to-transparent pt-10 pb-12 border-b border-slate-200/80">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold mb-3 border border-indigo-200/80">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Internal Campus Talent & Recruitment Network</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
                Find your dream campus project or assemble your team.
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
                Connect with student-led initiatives, UKM committees, and hackathon teams. Our <span className="font-semibold text-slate-900">Smart Match</span> algorithm pairs your verified college skills with open positions.
              </p>
            </div>

            {/* Quick Metrics & Call to Action */}
            <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
              <Link
                href="/projects/create"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold shadow-md shadow-slate-900/10 transition-all hover:scale-[1.01]"
              >
                <PlusCircle className="w-4 h-4 text-indigo-400" />
                Post Project / Oprec
              </Link>
              <div className="flex items-center gap-4 px-4 py-2.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs text-xs text-slate-600">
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

      {/* Two-Way Marketplace Switcher Banner */}
      <section className="container mx-auto px-4 max-w-6xl mt-6">
        <div className="p-5 rounded-3xl bg-slate-900 text-white shadow-lg shadow-slate-900/5 flex flex-col sm:flex-row items-center justify-between gap-4 border border-slate-800">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-white/10 backdrop-blur flex items-center justify-center text-indigo-300 shrink-0 border border-white/10">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-sm sm:text-base text-white">Looking for specific workmates or teammates?</h4>
              <p className="text-xs text-slate-300">
                Browse our student talent directory directly and send personalized collaboration invites.
              </p>
            </div>
          </div>
          <Link
            href="/talent"
            className="shrink-0 px-4 py-2.5 rounded-xl bg-white text-slate-950 hover:bg-indigo-50 text-xs font-bold shadow-sm transition-all flex items-center gap-1.5"
          >
            <span>Explore Workmates</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* Main Filter & Project Feed */}
      <section className="container mx-auto px-4 max-w-6xl mt-6">
        <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-sm space-y-4 mb-8">
          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by project name, role title, or skill (e.g. Frontend, Figma, Sponsorship)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm shadow-2xs transition-all"
            />
          </div>

          {/* Campus Scoping Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-700 flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                Campus Scope:
              </span>
              <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setSelectedCampusScope('my-campus')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                    selectedCampusScope === 'my-campus'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>My Campus ({profile?.university?.short_name || 'UI'})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCampusScope('cross-campus')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                    selectedCampusScope === 'cross-campus'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Globe2 className="w-3.5 h-3.5" />
                  <span>Inter-Univ Hackathons</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCampusScope('all')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all ${
                    selectedCampusScope === 'all'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Campuses
                </button>
              </div>
            </div>

            {/* Smart Match Toggle for Logged In User */}
            {userSkills.length > 0 && (
              <label className="flex items-center gap-1.5 cursor-pointer select-none font-semibold text-slate-700 bg-indigo-50/70 hover:bg-indigo-50 px-2.5 py-1.5 rounded-lg border border-indigo-100 transition-colors">
                <input
                  type="checkbox"
                  checked={onlyMyMatches}
                  onChange={(e) => setOnlyMyMatches(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                />
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Show Only Matching My Skills ({userSkills.length})</span>
              </label>
            )}
          </div>

          {/* Category Chips and Skill Select */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                    selectedCategory === cat
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-slate-600">Filter Skill:</span>
              <select
                value={selectedSkill}
                onChange={(e) => setSelectedSkill(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
              >
                <option value="All">All Skills</option>
                {POPULAR_CAMPUS_SKILLS.slice(0, 25).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Project Cards Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-72 bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
                <div className="h-4 bg-slate-200 rounded w-1/3" />
                <div className="h-6 bg-slate-200 rounded w-3/4" />
                <div className="h-16 bg-slate-100 rounded-xl" />
              </div>
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
              <Compass className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-lg">No Projects Found</h3>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              No open listings match your current filters. Try changing your campus scope, clearing skill filters, or post a new recruitment yourself!
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => {
                  setSelectedCampusScope('all');
                  setSelectedCategory('All');
                  setSelectedSkill('All');
                  setOnlyMyMatches(false);
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
              >
                Reset Filters
              </button>
              <Link
                href="/projects/create"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                Post Recruitment
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
