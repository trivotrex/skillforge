'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Profile } from '@/types/database';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { POPULAR_CAMPUS_SKILLS } from '@/lib/matchmaking';
import { InviteWorkmateModal } from '@/components/InviteWorkmateModal';
import { ScrollReveal } from '@/components/ScrollReveal';
import {
  Search,
  Users,
  GraduationCap,
  Sparkles,
  ExternalLink,
  Building2,
  Check,
  PlusCircle,
} from 'lucide-react';

const AVATAR_GRADIENTS = [
  'from-blue-600 to-indigo-600 shadow-blue-900/30',
  'from-emerald-600 to-teal-700 shadow-emerald-900/30',
  'from-purple-600 to-indigo-700 shadow-purple-900/30',
  'from-amber-600 to-orange-700 shadow-amber-900/30',
  'from-sky-600 to-cyan-700 shadow-sky-900/30',
  'from-rose-600 to-pink-700 shadow-rose-900/30',
];

function getAvatarGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
}

export default function TalentDirectoryPage() {
  const router = useRouter();
  const { user, profile } = useAuth();
  const [talents, setTalents] = useState<Profile[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUniv, setSelectedUniv] = useState<string>('all');
  const [selectedSkill, setSelectedSkill] = useState<string>('All');
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(true);
  const [sortBy, setSortBy] = useState<'match' | 'recent' | 'university'>('recent');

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

  const currentUserUnivId = profile?.university_id;

  // Ensure the viewer's own completed profile is included in the directory
  const allTalents = useMemo(() => {
    if (!talents) return [];
    if (profile && profile.skill_tags && profile.skill_tags.length > 0) {
      const exists = talents.some((t) => t.id === profile.id);
      if (!exists) {
        return [profile, ...talents];
      }
    }
    return talents;
  }, [talents, profile]);

  const filteredTalents = useMemo(() => {
    return allTalents.filter((t) => {
      // University Scope Filter (match viewer's university when scoped)
      if (selectedUniv === 'my-campus') {
        if (currentUserUnivId && t.university_id !== currentUserUnivId) {
          return false;
        }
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
    }).sort((a, b) => {
      if (sortBy === 'recent') {
        const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
        const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
        return bTime - aTime;
      }
      if (sortBy === 'university') {
        const nameA = a.university?.name || a.university_id || '';
        const nameB = b.university?.name || b.university_id || '';
        return nameA.localeCompare(nameB);
      }
      if (sortBy === 'match') {
        const viewerSkills = profile?.skill_tags || [];
        const overlapA = a.skill_tags?.filter((s) => viewerSkills.includes(s)).length || 0;
        const overlapB = b.skill_tags?.filter((s) => viewerSkills.includes(s)).length || 0;
        return overlapB - overlapA;
      }
      return 0;
    });
  }, [allTalents, currentUserUnivId, selectedUniv, onlyAvailable, selectedSkill, searchQuery, sortBy, profile?.skill_tags]);

  const handleOpenInvite = (candidate: Profile) => {
    if (!user) {
      router.push('/login');
      return;
    }
    setSelectedCandidate(candidate);
    setIsInviteModalOpen(true);
  };

  return (
    <div className="flex-1 pb-16 bg-[#0a0f1d] min-h-screen text-slate-100">
      {/* Hero Section */}
      <section className="sf-hero-surface border-b border-sf-border py-12 sm:py-16">
        <ScrollReveal>
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-950/70 text-sky-300 text-xs font-semibold mb-3 border border-blue-800/60 shadow-xs">
                <Users className="w-3.5 h-3.5 text-sky-400" />
                <span>Campus Talent & Workmates Directory</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
                Find skilled student workmates across colleges.
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed font-normal">
                Need a frontend hacker, UI/UX designer, or sponsorship lead? Search verified student talent by skill, review their campus affiliation, and invite them directly to your team.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
              <Link
                href="/projects/create"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold shadow-lg shadow-blue-600/30 transition-all hover:scale-[1.01]"
              >
                <PlusCircle className="w-4 h-4 text-sky-200" />
                Post Project Recruitment
              </Link>
              <div className="flex items-center gap-4 px-4 py-2.5 rounded-2xl bg-[#0f172a] border border-[#1e2d4a] shadow-xs text-xs text-slate-300">
                <div>
                  <span className="font-black text-white block text-base leading-none">
                    {isLoading || talents === null ? (
                      <span className="inline-block h-5 w-10 animate-pulse rounded bg-white/10" />
                    ) : (
                      filteredTalents.length
                    )}
                  </span>
                  <span className="text-slate-400">
                    {selectedUniv === 'my-campus' ? 'Campus Teammates' : 'Matching Students'}
                  </span>
                </div>
                <div className="h-6 w-px bg-[#1e2d4a]" />
                <div>
                  <span className="font-black text-emerald-400 block text-base leading-none">
                    {isLoading || talents === null ? (
                      <span className="inline-block h-5 w-10 animate-pulse rounded bg-white/10" />
                    ) : (
                      filteredTalents.filter((t) => t.is_available_for_workmates !== false).length
                    )}
                  </span>
                  <span className="text-slate-400">Available for Teams</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        </ScrollReveal>
      </section>

      {/* Main Content & Filters */}
      <section className="container mx-auto px-4 max-w-6xl mt-8">
        <ScrollReveal className="mb-8">
        <div className="space-y-4 rounded-2xl border border-sf-border bg-sf-surface p-4 shadow-lg sm:p-5">
          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="talent-search"
              type="text"
              placeholder="Search by student name, major, or skill tag (e.g. Next.js, Figma, Sponsorship)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#1e2d4a] bg-[#0c1427] text-white font-medium placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm transition-all"
            />
            <label htmlFor="talent-search" className="sr-only">Search students by name, major, or skill</label>
          </div>

          {/* Scope & Quick Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#1e2d4a] text-xs">
            {/* Campus Scope Toggle */}
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-300 flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-sky-400" />
                Campus Scope:
              </span>
              <div className="inline-flex rounded-xl bg-[#0c1427] p-1 border border-[#1e2d4a]">
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      router.push('/login');
                      return;
                    }
                    setSelectedUniv('my-campus');
                  }}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    selectedUniv === 'my-campus'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  My Campus{profile?.university?.short_name ? ` (${profile.university.short_name})` : ''}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedUniv('all')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    selectedUniv === 'all'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  All Universities
                </button>
              </div>
            </div>

            {/* University Dropdown & Available checkbox */}
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <select
                id="talent-university-filter"
                value={selectedUniv}
                onChange={(e) => setSelectedUniv(e.target.value)}
                className="w-full min-w-0 max-w-full rounded-xl border border-[#1e2d4a] bg-[#0c1427] px-3 py-1.5 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-sky-500 sm:w-auto"
              >
                <option value="my-campus">🏛️ Scoped: My Campus</option>
                <option value="all">🌐 All Universities</option>
                {PRESEEDED_UNIVERSITIES.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.short_name} — {u.name}
                  </option>
                ))}
              </select>
              <label htmlFor="talent-university-filter" className="sr-only">Filter by university</label>

              <select
                id="talent-skill-filter"
                value={selectedSkill}
                onChange={(e) => setSelectedSkill(e.target.value)}
                className="w-full min-w-0 max-w-full rounded-xl border border-[#1e2d4a] bg-[#0c1427] px-3 py-1.5 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-sky-500 sm:w-auto"
              >
                <option value="All">All Skill Tags</option>
                {POPULAR_CAMPUS_SKILLS.slice(0, 20).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <label htmlFor="talent-skill-filter" className="sr-only">Filter by skill</label>

              {/* Sorting dropdown */}
              <select
                id="talent-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full min-w-0 max-w-full rounded-xl border border-sky-800/80 bg-sky-950/40 px-3 py-1.5 text-xs font-bold text-sky-200 focus:outline-none focus:ring-2 focus:ring-sky-500 sm:w-auto"
              >
                <option value="recent">⚡ Sort: Recently Joined</option>
                <option value="match">🎯 Sort: Best Skill Overlap</option>
                <option value="university">🏛️ Sort: By University</option>
              </select>
              <label htmlFor="talent-sort" className="sr-only">Sort candidates</label>

              <label className="flex items-center gap-1.5 cursor-pointer select-none font-semibold text-slate-300 bg-[#0c1427] px-3 py-1.5 rounded-xl border border-[#1e2d4a] hover:bg-[#14203d] transition-colors">
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                  className="rounded text-sky-500 focus:ring-sky-500 w-3.5 h-3.5"
                />
                <span>Actively Available Only</span>
              </label>
            </div>
          </div>
        </div>
        </ScrollReveal>

        {/* Talent Cards Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-64 bg-[#0f172a] rounded-3xl border border-[#1e2d4a] p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#16223e]" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 bg-[#16223e] rounded w-2/3" />
                    <div className="h-3 bg-[#16223e] rounded w-1/2" />
                  </div>
                </div>
                <div className="h-16 bg-[#0c1427] rounded-xl" />
                <div className="h-8 bg-[#16223e] rounded-xl" />
              </div>
            ))}
          </div>
        ) : filteredTalents.length === 0 ? (
          <div className="bg-[#0f172a] rounded-3xl border border-[#1e2d4a] p-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#16223e] text-sky-400 flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-white text-lg">No Student Workmates Found</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              No matching profiles found with your current filters. Try switching campus scope to &quot;All Universities&quot; or clearing your skill filters.
            </p>
            <button
              onClick={() => {
                setSelectedUniv('all');
                setSelectedSkill('All');
                setSearchQuery('');
                setOnlyAvailable(false);
              }}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-md shadow-blue-600/30"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTalents.map((t, idx) => {
              const univ = t.university || PRESEEDED_UNIVERSITIES.find((u) => u.id === t.university_id);

              return (
                <ScrollReveal key={t.id} delay={(idx % 6) * 60} scrollLinked>
                  <div
                  className="sf-interactive-card group flex flex-col justify-between space-y-4 rounded-2xl border border-[#1e2d4a] bg-[#0f172a] p-6 shadow-lg"
                >
                  {/* Top Bar with Avatar & Univ Badge */}
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-2xl bg-gradient-to-tr ${getAvatarGradient(t.full_name || 'Student')} text-white font-black text-lg flex items-center justify-center shadow-md group-hover:scale-105 transition-transform shrink-0`}>
                          {t.full_name?.charAt(0) || 'S'}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h3 className="font-extrabold text-white text-base leading-tight">
                              {t.full_name}
                            </h3>
                            {user && t.id === user.id && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/40">
                                You
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400 mt-0.5">
                            <GraduationCap className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                            <span>{t.major || 'Undergraduate'}</span>
                            {t.cohort_year && (
                              <>
                                <span aria-hidden="true" className="text-slate-600">·</span>
                                <span>Class of {t.cohort_year}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* University Badge */}
                      {univ && (
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border shadow-xs shrink-0 ${
                            univ.badge_color || 'bg-[#16223e] text-slate-200 border-[#24375b]'
                          }`}
                        >
                          {univ.short_name}
                        </span>
                      )}
                    </div>

                    {/* Bio */}
                    {t.bio && (
                      <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed mb-3 font-normal">
                        {t.bio}
                      </p>
                    )}

                    {/* Skills Tag Pills */}
                    <div className="flex flex-wrap gap-1.5">
                      {t.skill_tags?.map((skill) => (
                        <span
                          key={skill}
                          className="text-[11px] px-2 py-0.5 rounded-lg bg-[#16223e] text-slate-200 font-medium border border-[#24375b]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Bottom Actions */}
                  <div className="pt-4 border-t border-[#1e2d4a] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {t.is_available_for_workmates !== false ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-800/60">
                          <Check className="w-3 h-3" />
                          Available
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-500">
                          Busy
                        </span>
                      )}

                      {t.portfolio_url && (
                        <a
                          href={t.portfolio_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-slate-400 hover:text-sky-400 p-1 transition-colors"
                          title="View Portfolio"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    {user && t.id === user.id ? (
                      <Link
                        href="/profile"
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-[#16223e] hover:bg-[#1f3158] text-slate-200 border border-[#253966] text-xs font-bold transition-all"
                      >
                        Your Profile
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenInvite(t)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-600/30 transition-all hover:scale-[1.04] active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3 text-sky-200" />
                        Invite to Team
                      </button>
                    )}
                  </div>
                </div>
              </ScrollReveal>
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
