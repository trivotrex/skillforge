'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Profile } from '@/types/database';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { POPULAR_CAMPUS_SKILLS } from '@/lib/matchmaking';
import { InviteWorkmateModal } from '@/components/InviteWorkmateModal';
import {
  Search,
  Users,
  GraduationCap,
  Sparkles,
  ExternalLink,
  MessageSquare,
  Building2,
  CheckCircle,
  Filter,
  Check,
  PlusCircle,
} from 'lucide-react';

export default function TalentDirectoryPage() {
  const { user, profile } = useAuth();
  const [talents, setTalents] = useState<Profile[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUniv, setSelectedUniv] = useState<string>('my-campus');
  const [selectedSkill, setSelectedSkill] = useState<string>('All');
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(true);

  // Invite modal state
  const [selectedCandidate, setSelectedCandidate] = useState<Profile | null>(null);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  useEffect(() => {
    async function loadTalent() {
      setIsLoading(true);
      try {
        const data = await dataService.getTalentProfiles();
        setTalents(data);
      } catch (err) {
        console.error('Failed to load talent', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadTalent();
  }, []);

  const userUnivId = profile?.university_id || 'univ-ui';

  const filteredTalents = useMemo(() => {
    return talents.filter((t) => {
      // Exclude self from workmate list
      if (user && t.id === user.id) return false;

      // University Scope Filter
      if (selectedUniv === 'my-campus') {
        if (t.university_id && t.university_id !== userUnivId) return false;
      } else if (selectedUniv !== 'all') {
        if (t.university_id !== selectedUniv) return false;
      }

      // Availability Filter
      if (onlyAvailable && t.is_available_for_workmates === false) {
        return false;
      }

      // Skill Filter
      if (selectedSkill !== 'All') {
        const hasSkill = t.skill_tags?.some(
          (s) => s.toLowerCase() === selectedSkill.toLowerCase()
        );
        if (!hasSkill) return false;
      }

      // Search Query (name, major, skills, bio)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = t.full_name?.toLowerCase().includes(q);
        const matchesMajor = t.major?.toLowerCase().includes(q);
        const matchesBio = t.bio?.toLowerCase().includes(q);
        const matchesSkill = t.skill_tags?.some((s) => s.toLowerCase().includes(q));
        if (!matchesName && !matchesMajor && !matchesBio && !matchesSkill) {
          return false;
        }
      }

      return true;
    });
  }, [talents, user, userUnivId, selectedUniv, onlyAvailable, selectedSkill, searchQuery]);

  const handleOpenInvite = (candidate: Profile) => {
    if (!user) {
      window.location.href = '/login';
      return;
    }
    setSelectedCandidate(candidate);
    setIsInviteModalOpen(true);
  };

  return (
    <div className="flex-1 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-100/80 via-indigo-50/20 to-transparent pt-10 pb-12 border-b border-slate-200/80">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold mb-3 border border-indigo-200/80">
                <Users className="w-3.5 h-3.5 text-indigo-600" />
                <span>Campus Talent & Workmates Directory</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
                Find skilled student workmates across colleges.
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
                Need a frontend hacker, UI/UX designer, or sponsorship lead? Search verified student talent by skill, review their campus affiliation, and invite them directly to your team.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
              <Link
                href="/projects/create"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold shadow-md shadow-slate-900/10 transition-all hover:scale-[1.01]"
              >
                <PlusCircle className="w-4 h-4 text-indigo-400" />
                Post Project Recruitment
              </Link>
              <div className="flex items-center gap-4 px-4 py-2.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs text-xs text-slate-600">
                <div>
                  <span className="font-extrabold text-slate-900 block text-base leading-none">
                    {talents.length}
                  </span>
                  <span>Registered Students</span>
                </div>
                <div className="h-6 w-px bg-slate-200" />
                <div>
                  <span className="font-extrabold text-emerald-600 block text-base leading-none">
                    {talents.filter((t) => t.is_available_for_workmates !== false).length}
                  </span>
                  <span>Available for Teams</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content & Filters */}
      <section className="container mx-auto px-4 max-w-6xl mt-8">
        <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-sm space-y-4 mb-8">
          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by student name, major, or skill tag (e.g. Next.js, Figma, Sponsorship)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm shadow-2xs transition-all"
            />
          </div>

          {/* Scope & Quick Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
            {/* Campus Scope Toggle */}
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-700 flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                Campus Scope:
              </span>
              <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setSelectedUniv('my-campus')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all ${
                    selectedUniv === 'my-campus'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  My Campus ({profile?.university?.short_name || 'UI'})
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedUniv('all')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all ${
                    selectedUniv === 'all'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Universities
                </button>
              </div>
            </div>

            {/* University Dropdown & Available checkbox */}
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={selectedUniv}
                onChange={(e) => setSelectedUniv(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
              >
                <option value="my-campus">🏛️ Scoped: My Campus</option>
                <option value="all">🌐 All Universities</option>
                {PRESEEDED_UNIVERSITIES.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.short_name} — {u.name}
                  </option>
                ))}
              </select>

              <select
                value={selectedSkill}
                onChange={(e) => setSelectedSkill(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
              >
                <option value="All">All Skill Tags</option>
                {POPULAR_CAMPUS_SKILLS.slice(0, 20).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <label className="flex items-center gap-1.5 cursor-pointer select-none font-semibold text-slate-700 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 transition-colors">
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                />
                <span>Actively Available Only</span>
              </label>
            </div>
          </div>
        </div>

        {/* Talent Cards Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-64 bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-200" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 bg-slate-200 rounded w-2/3" />
                    <div className="h-3 bg-slate-200 rounded w-1/2" />
                  </div>
                </div>
                <div className="h-16 bg-slate-100 rounded-xl" />
                <div className="h-8 bg-slate-200 rounded-xl" />
              </div>
            ))}
          </div>
        ) : filteredTalents.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-lg">No Student Workmates Found</h3>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              No matching profiles found with your current filters. Try switching campus scope to &quot;All Universities&quot; or clearing your skill filters.
            </p>
            <button
              onClick={() => {
                setSelectedUniv('all');
                setSelectedSkill('All');
                setSearchQuery('');
                setOnlyAvailable(false);
              }}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTalents.map((t) => {
              const univ = t.university || PRESEEDED_UNIVERSITIES.find((u) => u.id === t.university_id);

              return (
                <div
                  key={t.id}
                  className="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all p-6 flex flex-col justify-between space-y-4 group"
                >
                  {/* Top Bar with Avatar & Univ Badge */}
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white font-black text-lg flex items-center justify-center shadow-md shadow-indigo-100 group-hover:scale-105 transition-transform">
                          {t.full_name?.charAt(0) || 'S'}
                        </div>
                        <div>
                          <h3 className="font-extrabold text-slate-900 text-base leading-tight">
                            {t.full_name}
                          </h3>
                          <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                            <GraduationCap className="w-3.5 h-3.5" />
                            {t.major || 'Student'} • {t.cohort_year || '2024'}
                          </p>
                        </div>
                      </div>

                      {/* University Badge */}
                      {univ && (
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border shadow-xs shrink-0 ${
                            univ.badge_color || 'bg-slate-100 text-slate-800 border-slate-200'
                          }`}
                        >
                          {univ.short_name}
                        </span>
                      )}
                    </div>

                    {/* Bio */}
                    {t.bio && (
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mb-3">
                        {t.bio}
                      </p>
                    )}

                    {/* Skills Tag Pills */}
                    <div className="flex flex-wrap gap-1.5">
                      {t.skill_tags?.map((skill) => (
                        <span
                          key={skill}
                          className="text-[11px] px-2 py-0.5 rounded-lg bg-indigo-50/80 text-indigo-700 font-medium border border-indigo-100"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Bottom Actions */}
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {t.is_available_for_workmates !== false ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <Check className="w-3 h-3" />
                          Available
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-600">
                          Busy
                        </span>
                      )}

                      {t.portfolio_url && (
                        <a
                          href={t.portfolio_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-slate-600 hover:text-indigo-600 p-1"
                          title="View Portfolio"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenInvite(t)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm shadow-indigo-200 transition-all hover:scale-[1.02]"
                    >
                      <Sparkles className="w-3 h-3" />
                      Invite to Team
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Invite Modal */}
      <InviteWorkmateModal
        candidate={selectedCandidate}
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
      />
    </div>
  );
}
