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
    <div className="flex-1 pb-16 bg-[#0a0f1d] min-h-screen text-slate-100">
      {/* Hero & Announcement Header */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#0e162a] via-[#0a0f1d] to-[#0a0f1d] pt-10 pb-12 border-b border-[#1e2d4a]">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-950/70 text-sky-300 text-xs font-semibold mb-3 border border-blue-800/60 shadow-xs">
                <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                <span>Internal Campus Talent & Recruitment Network</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
                Find your dream campus project or assemble your team.
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed font-normal">
                Connect with student-led initiatives, UKM committees, and hackathon teams. Our <span className="font-semibold text-sky-400">Smart Match</span> algorithm pairs your verified college skills with open positions.
              </p>
            </div>

            {/* Quick Metrics & Call to Action */}
            <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
              <Link
                href="/projects/create"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold shadow-lg shadow-blue-600/30 transition-all hover:scale-[1.01]"
              >
                <PlusCircle className="w-4 h-4 text-sky-200" />
                Post Project / Oprec
              </Link>
              <div className="flex items-center gap-4 px-4 py-2.5 rounded-2xl bg-[#0f172a] border border-[#1e2d4a] shadow-xs text-xs text-slate-300">
                <div>
                  <span className="font-black text-white block text-base leading-none">
                    {projects.length}
                  </span>
                  <span className="text-slate-400">Active Posts</span>
                </div>
                <div className="h-6 w-px bg-[#1e2d4a]" />
                <div>
                  <span className="font-black text-sky-400 block text-base leading-none">
                    {totalOpenRoles}
                  </span>
                  <span className="text-slate-400">Open Roles</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Two-Way Marketplace Switcher Banner */}
      <section className="container mx-auto px-4 max-w-6xl mt-6">
        <div className="p-5 rounded-3xl bg-[#0f172a] text-white shadow-xl shadow-black/20 flex flex-col sm:flex-row items-center justify-between gap-4 border border-[#1e2d4a]">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#16223e] flex items-center justify-center text-sky-400 shrink-0 border border-[#24375b]">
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
            className="shrink-0 px-4 py-2.5 rounded-xl bg-blue-600 text-white hover:bg-blue-500 text-xs font-bold shadow-md shadow-blue-600/30 transition-all flex items-center gap-1.5"
          >
            <span>Explore Workmates</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* Main Filter & Project Feed */}
      <section className="container mx-auto px-4 max-w-6xl mt-6">
        <div className="bg-[#0f172a] p-5 rounded-3xl border border-[#1e2d4a] shadow-lg space-y-4 mb-8">
          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by project name, role title, or skill (e.g. Frontend, Figma, Sponsorship)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#1e2d4a] bg-[#0c1427] text-white font-medium placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm transition-all"
            />
          </div>

          {/* Campus Scoping Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#1e2d4a] text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-300 flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-sky-400" />
                Campus Scope:
              </span>
              <div className="inline-flex rounded-xl bg-[#0c1427] p-1 border border-[#1e2d4a]">
                <button
                  type="button"
                  onClick={() => setSelectedCampusScope('my-campus')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                    selectedCampusScope === 'my-campus'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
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
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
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
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  All Campuses
                </button>
              </div>
            </div>

            {/* Smart Match Toggle for Logged In User */}
            {userSkills.length > 0 && (
              <label className="flex items-center gap-1.5 cursor-pointer select-none font-semibold text-slate-200 bg-[#14203d] hover:bg-[#1a2b50] px-3 py-1.5 rounded-xl border border-blue-900/50 transition-colors">
                <input
                  type="checkbox"
                  checked={onlyMyMatches}
                  onChange={(e) => setOnlyMyMatches(e.target.checked)}
                  className="rounded text-sky-500 focus:ring-sky-500 w-3.5 h-3.5"
                />
                <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                <span>Show Only Matching My Skills ({userSkills.length})</span>
              </label>
            )}
          </div>

          {/* Category Chips and Skill Select */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#1e2d4a]">
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-blue-600 text-white shadow-sm font-bold'
                      : 'bg-[#0c1427] text-slate-300 hover:bg-[#16223e] hover:text-white border border-[#1e2d4a]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400 font-medium">Filter by Skill:</span>
              <select
                value={selectedSkill}
                onChange={(e) => setSelectedSkill(e.target.value)}
                className="bg-[#0c1427] text-white border border-[#1e2d4a] rounded-xl px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer"
              >
                <option value="All">All Campus Skills</option>
                {POPULAR_CAMPUS_SKILLS.map((skill) => (
                  <option key={skill} value={skill}>
                    {skill}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Project Feed List */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="bg-[#0f172a] rounded-3xl border border-[#1e2d4a] p-6 space-y-4 animate-pulse"
              >
                <div className="h-4 bg-[#16223e] rounded w-1/4" />
                <div className="h-6 bg-[#16223e] rounded w-3/4" />
                <div className="h-16 bg-[#16223e] rounded" />
                <div className="h-10 bg-[#16223e] rounded" />
              </div>
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="bg-[#0f172a] rounded-3xl border border-[#1e2d4a] p-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#16223e] text-slate-400 flex items-center justify-center mx-auto">
              <Compass className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">No Matching Campus Opportunities</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Try resetting your search query, changing your campus scope, or exploring other skill categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCampusScope('all');
                setSelectedCategory('All');
                setSelectedSkill('All');
                setOnlyMyMatches(false);
              }}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-md shadow-blue-600/30"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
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
