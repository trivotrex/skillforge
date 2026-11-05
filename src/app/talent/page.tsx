'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Profile } from '@/types/database';
import { dataService } from '@/lib/supabaseClient';
import { useAuth } from '@/context/AuthContext';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { POPULAR_CAMPUS_SKILLS } from '@/lib/matchmaking';
import { InviteWorkmateModal } from '@/components/InviteWorkmateModal';
import { ScrollReveal } from '@/components/ScrollReveal';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { CountUpNumber } from '@/components/ui/CountUpNumber';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SpotlightCard } from '@/components/react-bits/SpotlightCard';
import { TierBadge } from '@/components/subscription/TierBadge';
import { useSubscription } from '@/hooks/useSubscription';
import {
  Search,
  Users,
  GraduationCap,
  Sparkles,
  ExternalLink,
  Building2,
  Check,
  PlusCircle,
  ArrowLeft,
  ArrowRight,
  Lock,
} from 'lucide-react';

const ACTIVE_CAMPUS_IDS = ['univ-ui', 'univ-itb', 'univ-ugm', 'univ-its', 'univ-binus', 'univ-unair'];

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

const CARD_HOVER = 'sf-card-hover';

export default function TalentDirectoryPage() {
  const router = useRouter();
  const { user, profile } = useAuth();
  const { isPlusOrHigher, openUpgradeModal } = useSubscription();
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

  const stripRef = useRef<HTMLDivElement>(null);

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
      if (!exists) return [profile, ...talents];
    }
    return talents;
  }, [talents, profile]);

  const builderStats = useMemo(() => {
    if (!talents) return null;
    const campuses = new Set(allTalents.map((t) => t.university_id).filter(Boolean));
    const skillCounts = new Map<string, number>();
    allTalents.forEach((t) => t.skill_tags?.forEach((s) => skillCounts.set(s, (skillCounts.get(s) ?? 0) + 1)));
    const topSkill = [...skillCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    return {
      builders: allTalents.length,
      campuses: campuses.size,
      topSkill: topSkill ?? '—',
    };
  }, [talents, allTalents]);

  const statSkeleton = (
    <span className="inline-block h-7 w-10 animate-pulse rounded bg-white/10" aria-hidden="true" />
  );

  const featuredBuilders = useMemo(
    () =>
      [...allTalents]
        .filter((t) => t.is_available_for_workmates !== false)
        .sort((a, b) => {
          const proDiff =
            Number(b.subscription_tier === 'pro') - Number(a.subscription_tier === 'pro');
          if (proDiff !== 0) return proDiff;
          return new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime();
        })
        .slice(0, 8),
    [allTalents]
  );

  const campusGroups = useMemo(() => {
    const active = ACTIVE_CAMPUS_IDS.map((id) => PRESEEDED_UNIVERSITIES.find((u) => u.id === id)).filter(
      (u): u is (typeof PRESEEDED_UNIVERSITIES)[number] => Boolean(u)
    );
    const others = PRESEEDED_UNIVERSITIES.filter((u) => !ACTIVE_CAMPUS_IDS.includes(u.id)).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
    return { active, others };
  }, []);

  const filteredTalents = useMemo(() => {
    return allTalents.filter((t) => {
      if (selectedUniv === 'my-campus') {
        if (currentUserUnivId && t.university_id !== currentUserUnivId) return false;
      } else if (selectedUniv !== 'all') {
        if (t.university_id !== selectedUniv) return false;
      }

      if (onlyAvailable && t.is_available_for_workmates === false) return false;

      if (selectedSkill !== 'All') {
        const hasSkill = t.skill_tags?.some((s) => s.toLowerCase() === selectedSkill.toLowerCase());
        if (!hasSkill) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = t.full_name?.toLowerCase().includes(q);
        const matchesMajor = t.major?.toLowerCase().includes(q);
        const matchesBio = t.bio?.toLowerCase().includes(q);
        const matchesSkill = t.skill_tags?.some((s) => s.toLowerCase().includes(q));
        if (!matchesName && !matchesMajor && !matchesBio && !matchesSkill) return false;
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
    if (!isPlusOrHigher) {
      openUpgradeModal({
        feature: 'Direct Invite to Squad',
        title: 'Invite workmates with Plus',
        description:
          'Plus ($2/mo) unlocks direct Invite to Squad on every talent card, so you can bring verified students straight into your open roles.',
        recommendedTier: 'plus',
      });
      return;
    }
    setSelectedCandidate(candidate);
    setIsInviteModalOpen(true);
  };

  const handlePortfolioClick = (candidate: Profile) => {
    if (!isPlusOrHigher) {
      openUpgradeModal({
        feature: 'Portfolio & CV badges',
        title: 'See full portfolio links with Plus',
        description:
          'Plus ($2/mo) unlocks portfolio, GitHub, and CV badge links on student profiles — so you can evaluate work before you invite.',
        recommendedTier: 'plus',
      });
      return;
    }
    if (candidate.portfolio_url) {
      window.open(candidate.portfolio_url, '_blank', 'noopener,noreferrer');
    }
  };

  const scrollStrip = (direction: 1 | -1) => {
    const track = stripRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>('[data-builder-card]');
    const step = card ? card.offsetWidth + 16 : track.clientWidth * 0.8;
    track.scrollBy({ left: step * direction, behavior: 'smooth' });
  };

  return (
    <div className="flex-1 pb-16 bg-[#0a0f1d] min-h-screen text-slate-100">
      <PageHeroHeader
        badge="Campus Talent & Workmates Directory"
        badgeIcon={Users}
        title="Find skilled student workmates across colleges."
        subtitle="Need a frontend hacker, UI/UX designer, or sponsorship lead? Search verified student talent by skill and invite them straight to your team."
        stats={[
          { label: 'Verified builders', value: builderStats ? <CountUpNumber value={builderStats.builders} /> : statSkeleton },
          { label: 'Campuses', value: builderStats ? <CountUpNumber value={builderStats.campuses} /> : statSkeleton },
          { label: 'Top skill', value: builderStats ? builderStats.topSkill : statSkeleton },
        ]}
        actions={
          <>
            <Link href="/projects/create" className="sf-btn-primary text-sm">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Post a project
            </Link>
            <Link href="/" className="sf-btn-secondary text-sm">
              Browse opportunities
            </Link>
          </>
        }
      />

      {/* Featured builders glide strip */}
      {featuredBuilders.length > 0 && (
        <section className="container mx-auto max-w-6xl px-4 pt-10">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <SectionHeading
                className="flex-1"
                title="Featured builders this week"
                subtitle="Available students with the most recent activity."
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollStrip(-1)}
                aria-label="Previous builders"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.12] bg-white/5 text-slate-300 transition-all duration-200 hover:bg-white/10 hover:text-white active:scale-[0.97]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollStrip(1)}
                aria-label="Next builders"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.12] bg-white/5 text-slate-300 transition-all duration-200 hover:bg-white/10 hover:text-white active:scale-[0.97]"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          <div
            ref={stripRef}
            className="sf-fade-x flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {featuredBuilders.map((t) => {
              const univ = t.university || PRESEEDED_UNIVERSITIES.find((u) => u.id === t.university_id);
              const builderPro = t.subscription_tier === 'pro';
              return (
                <div
                  key={`featured-${t.id}`}
                  data-builder-card
                  className={`w-[264px] shrink-0 snap-start rounded-2xl border bg-sf-surface p-4 ${CARD_HOVER} ${
                    builderPro
                      ? 'border-sf-gold/50 shadow-[0_0_30px_-14px_rgba(245,158,11,0.5)]'
                      : 'border-white/[0.1]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {t.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={t.avatar_url}
                        alt=""
                        loading="lazy"
                        className={`h-11 w-11 rounded-xl border object-cover ${
                          builderPro ? 'border-sf-gold/50' : 'border-white/[0.12]'
                        }`}
                      />
                    ) : (
                      <span className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-tr ${getAvatarGradient(t.full_name || 'Student')} text-base font-black text-white`}>
                        {t.full_name?.charAt(0) || 'S'}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-bold text-white">{t.full_name}</p>
                        <TierBadge tier={t.subscription_tier ?? 'free'} proAsBuilder />
                      </div>
                      <p className="truncate text-[11px] text-slate-400">
                        {t.major || 'Undergraduate'}
                        {univ ? ` · ${univ.short_name}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {(t.skill_tags ?? []).slice(0, 3).map((skill) => (
                      <span key={skill} className="rounded-md border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-slate-300">
                        {skill}
                      </span>
                    ))}
                    {(t.skill_tags?.length ?? 0) > 3 && (
                      <span className="rounded-md border border-white/[0.08] bg-white/[0.02] px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                        +{(t.skill_tags?.length ?? 0) - 3} more
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenInvite(t)}
                    className={`mt-3 w-full text-[11px] ${isPlusOrHigher ? 'sf-btn-secondary' : 'sf-btn-secondary opacity-90'}`}
                  >
                    {isPlusOrHigher ? (
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <Lock className="h-3 w-3" aria-hidden="true" />
                    )}
                    {isPlusOrHigher ? 'Invite to Squad' : 'Invite to Squad · Plus'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Filters */}
      <section className="container mx-auto px-4 max-w-6xl mt-8">
        <ScrollReveal className="mb-8">
          <div className="space-y-4 rounded-2xl border border-sf-border bg-sf-surface p-4 sm:p-5">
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

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#1e2d4a] text-xs">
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
                      selectedUniv === 'my-campus' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    My Campus{profile?.university?.short_name ? ` (${profile.university.short_name})` : ''}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedUniv('all')}
                    className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                      selectedUniv === 'all' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    All Universities
                  </button>
                </div>
              </div>

              <div className="flex min-w-0 flex-wrap items-center gap-3">
                <select
                  id="talent-university-filter"
                  value={selectedUniv}
                  onChange={(e) => setSelectedUniv(e.target.value)}
                  className="w-full min-w-0 max-w-full rounded-xl border border-[#1e2d4a] bg-[#0c1427] px-3 py-1.5 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-sky-500 sm:w-auto"
                >
                  <option value="my-campus">🏛️ Scoped: My Campus</option>
                  <option value="all">🌐 All Universities</option>
                  <optgroup label="🔥 Active Campuses (With Live Roles)">
                    {campusGroups.active.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.short_name} — {u.name}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="All Partner Campuses (A–Z)">
                    {campusGroups.others.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.short_name} — {u.name}
                      </option>
                    ))}
                  </optgroup>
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

                <select
                  id="talent-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'match' | 'recent' | 'university')}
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
              className="sf-btn-primary text-xs"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTalents.map((t, idx) => {
              const univ = t.university || PRESEEDED_UNIVERSITIES.find((u) => u.id === t.university_id);
              const skills = t.skill_tags ?? [];
              const builderPro = t.subscription_tier === 'pro';
              return (
                <ScrollReveal key={t.id} delay={(idx % 3) * 80}>
                  <SpotlightCard
                    className={`group flex h-full flex-col justify-between space-y-4 rounded-2xl border bg-sf-surface p-6 ${CARD_HOVER} ${
                      builderPro
                        ? 'border-sf-gold/50 shadow-[0_0_34px_-12px_rgba(245,158,11,0.5)]'
                        : 'border-sf-border'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3">
                          {t.avatar_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={t.avatar_url}
                              alt=""
                              loading="lazy"
                              className="h-12 w-12 shrink-0 rounded-2xl border border-white/[0.12] object-cover"
                            />
                          ) : (
                            <div className={`w-12 h-12 rounded-2xl bg-gradient-to-tr ${getAvatarGradient(t.full_name || 'Student')} text-white font-black text-lg flex items-center justify-center shrink-0`}>
                              {t.full_name?.charAt(0) || 'S'}
                            </div>
                          )}
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h3 className="font-extrabold text-white text-base leading-tight">{t.full_name}</h3>
                              <TierBadge tier={t.subscription_tier ?? 'free'} proAsBuilder />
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

                        {univ && (
                          <span
                            className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border shadow-xs shrink-0 ${
                              univ.badge_color || 'bg-[#16223e] text-slate-200 border-[#24375b]'
                            }`}
                            title="Verified campus"
                          >
                            {univ.short_name}
                          </span>
                        )}
                      </div>

                      <p className="line-clamp-2 text-xs text-slate-300 leading-relaxed mb-3 font-normal">
                        {t.bio || 'Verified campus builder — profile details coming soon.'}
                      </p>

                      <div className="flex flex-wrap gap-1.5">
                        {skills.slice(0, 3).map((skill) => (
                          <span
                            key={skill}
                            className="text-[11px] px-2 py-0.5 rounded-lg bg-[#16223e] text-slate-200 font-medium border border-[#24375b]"
                          >
                            {skill}
                          </span>
                        ))}
                        {skills.length > 3 && (
                          <span
                            title={skills.slice(3).join(' · ')}
                            className="text-[11px] px-2 py-0.5 rounded-lg bg-[#0c1427] text-slate-400 font-semibold border border-[#1e2d4a]"
                          >
                            +{skills.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-4 border-t border-[#1e2d4a] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {t.is_available_for_workmates !== false ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-800/60">
                            <Check className="w-3 h-3" />
                            Available
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-slate-500">Busy</span>
                        )}

                        {t.portfolio_url && (
                          <button
                            type="button"
                            onClick={() => handlePortfolioClick(t)}
                            className={`inline-flex items-center gap-1 text-xs p-1 transition-colors ${
                              isPlusOrHigher ? 'text-slate-400 hover:text-sky-400' : 'text-slate-500 hover:text-sf-action'
                            }`}
                            title={isPlusOrHigher ? 'View portfolio' : 'Portfolio links unlock with Plus'}
                          >
                            {isPlusOrHigher ? (
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span className="text-[10px] font-semibold">
                              {isPlusOrHigher ? 'Portfolio' : 'Portfolio · Plus'}
                            </span>
                          </button>
                        )}
                      </div>

                      {user && t.id === user.id ? (
                        <Link href="/profile" className="sf-btn-secondary text-xs">
                          Your profile
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenInvite(t)}
                          className={`text-xs ${isPlusOrHigher ? 'sf-btn-primary' : 'sf-btn-secondary'}`}
                        >
                          {isPlusOrHigher ? (
                            <Sparkles className="w-3 h-3" aria-hidden="true" />
                          ) : (
                            <Lock className="w-3 h-3" aria-hidden="true" />
                          )}
                          {isPlusOrHigher ? 'Invite to Squad' : 'Invite to Squad · Plus'}
                        </button>
                      )}
                    </div>
                  </SpotlightCard>
                </ScrollReveal>
              );
            })}
          </div>
        )}
      </section>

      <InviteWorkmateModal
        candidate={selectedCandidate}
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
      />
    </div>
  );
}
