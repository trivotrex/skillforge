'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Building2, Clock, Globe, Search } from 'lucide-react';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { HERO_OPPORTUNITY_TRACKS, type HeroOpportunityTrack } from '@/lib/taxonomy';

const HERO_CAMPUSES = [
  { id: 'univ-ui', code: 'UI' },
  { id: 'univ-itb', code: 'ITB' },
  { id: 'univ-ugm', code: 'UGM' },
  { id: 'univ-binus', code: 'BINUS' },
  { id: 'univ-ub', code: 'UB' },
  { id: 'univ-its', code: 'ITS' },
] as const;

interface HeroPreviewOpening {
  id: string;
  category: 'Committee' | 'Organization' | 'Competition';
  track: HeroOpportunityTrack;
  role: string;
  org: string;
  scope: string;
  scopeType: 'campus' | 'national';
  deadline: string;
}

const HERO_PREVIEW_OPENINGS: readonly HeroPreviewOpening[] = [
  {
    id: 'preview-committee',
    category: 'Committee',
    track: 'committees',
    role: 'Event Division',
    org: 'Annual Tech Expo',
    scope: 'UI',
    scopeType: 'campus',
    deadline: 'Closes in 5 days',
  },
  {
    id: 'preview-org',
    category: 'Organization',
    track: 'organizations',
    role: 'Public Relations Staff',
    org: 'Student Entrepreneur Association',
    scope: 'ITB',
    scopeType: 'campus',
    deadline: 'Closes in 9 days',
  },
  {
    id: 'preview-comp',
    category: 'Competition',
    track: 'competitions',
    role: 'UI/UX Designer',
    org: 'National Business Case Team',
    scope: 'Open National',
    scopeType: 'national',
    deadline: 'Closes in 14 days',
  },
];

interface RevolvingHeroProps {
  onSelectCampus: (universityId: string) => void;
  onSearchBoard: (params: { query: string; track: HeroOpportunityTrack }) => void;
}

export function RevolvingHero({ onSelectCampus, onSearchBoard }: RevolvingHeroProps) {
  const [heroQuery, setHeroQuery] = useState('');
  const [heroTrack, setHeroTrack] = useState<HeroOpportunityTrack>('all');

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearchBoard({ query: heroQuery.trim(), track: heroTrack });
  };

  return (
    <section
      id="hero"
      className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
    >
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-12 lg:py-16">
        <div className="grid items-center gap-6 sm:gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left column: clear headline, smaller subline, search + filter bar, CTAs, campus row */}
          <div className="min-w-0 lg:col-span-6">
            <h1 className="sf-hero-heading max-w-[16ch] text-[2rem] leading-[1.08] text-[var(--text-primary)] sm:text-[2.75rem] sm:leading-[1.06] lg:text-[3.25rem] lg:leading-[1.05]">
              Behind every great campus event is its crew.
            </h1>

            <p className="mt-3 max-w-lg text-sm leading-relaxed text-[var(--text-secondary)] sm:mt-4 sm:text-[15px]">
              Build with verified campus teammates across committees, organizations, and
              competition teams.
            </p>

            {/* Compact Search & Filter Bar */}
            <form
              onSubmit={handleSubmit}
              className="mt-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 transition-colors focus-within:border-[var(--border-strong)] sm:mt-6"
            >
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
                <div className="relative flex min-w-0 flex-1 items-center">
                  <Search
                    className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={heroQuery}
                    onChange={(event) => setHeroQuery(event.target.value)}
                    placeholder="Search roles, events, or skills..."
                    aria-label="Search roles, events, or skills"
                    className="sf-input-plain h-10 w-full min-w-0 pl-9 pr-3 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none sm:text-sm"
                  />
                </div>

                <span
                  aria-hidden="true"
                  className="hidden h-6 w-px shrink-0 bg-[var(--border-subtle)] sm:block"
                />

                <div className="flex items-center gap-1.5">
                  <CustomSelect
                    size="md"
                    variant="inset"
                    searchable={false}
                    value={heroTrack}
                    onChange={(val) => setHeroTrack(val as HeroOpportunityTrack)}
                    options={HERO_OPPORTUNITY_TRACKS.map((track) => ({
                      value: track.value,
                      label: track.label,
                    }))}
                    ariaLabel="Filter by opportunity type"
                    className="min-w-0 flex-1 rounded-lg sm:w-48 sm:flex-none"
                  />

                  <button
                    type="submit"
                    className="sf-btn-primary h-10 shrink-0 rounded-lg px-4 text-xs sm:text-sm"
                  >
                    Search
                  </button>
                </div>
              </div>
            </form>

            {/* Primary & Secondary Actions */}
            <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 sm:mt-4">
              <a
                href="#opportunities-board"
                className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:text-[var(--sf-action)] sm:text-sm"
              >
                Browse Open Roles
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
              <span aria-hidden="true" className="text-[var(--border-strong)]">
                ·
              </span>
              <Link
                href="/projects/create"
                className="sf-btn-secondary h-9 rounded-lg px-3.5 text-xs"
              >
                Post an Opening
              </Link>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-[var(--text-muted)] sm:mt-6 sm:text-[13px]">
              Open to students across{' '}
              {HERO_CAMPUSES.map((campus, index) => (
                <React.Fragment key={campus.id}>
                  {index > 0 && ', '}
                  <button
                    type="button"
                    onClick={() => onSelectCampus(campus.id)}
                    className="font-medium text-[var(--text-secondary)] underline-offset-4 transition-colors hover:text-[var(--text-primary)] hover:underline"
                  >
                    {campus.code}
                  </button>
                </React.Fragment>
              ))}{' '}
              &amp; more
            </p>
          </div>

          {/* Right column: scannable open recruitment preview cards */}
          <div className="min-w-0 lg:col-span-6">
            <div className="flex flex-col gap-2.5 sm:gap-3">
              {HERO_PREVIEW_OPENINGS.map((item) => {
                const ScopeIcon = item.scopeType === 'national' ? Globe : Building2;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSearchBoard({ query: '', track: item.track })}
                    className="group block w-full cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-left transition-colors hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sf-action)] sm:p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                        {item.category}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs tabular-nums text-[var(--text-muted)]">
                        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {item.deadline}
                      </span>
                    </div>

                    <p className="mt-2 text-[15px] font-semibold leading-snug text-[var(--text-primary)] sm:mt-2.5 sm:text-base">
                      {item.role}{' '}
                      <span className="font-normal text-[var(--text-muted)]">—</span>{' '}
                      <span className="font-medium text-[var(--text-secondary)]">{item.org}</span>
                    </p>

                    <div className="mt-2 flex items-center justify-between gap-3 text-xs sm:mt-2.5">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
                        <ScopeIcon className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                        {item.scope}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-[var(--text-muted)] transition-colors group-hover:text-[var(--sf-action)]">
                        Apply
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
