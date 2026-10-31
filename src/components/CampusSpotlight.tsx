'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, MapPin, Plus } from 'lucide-react';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { CampusScene, type CampusVariant } from '@/components/campus/CampusScene';
import type { ProjectWithRoles } from '@/types/database';

interface CampusSpotlightProps {
  projects: ProjectWithRoles[] | null;
  onSelectCampus: (universityId: string) => void;
}

interface CampusCounts {
  roles: number;
  projects: number;
}

export function CampusSpotlight({ projects, onSelectCampus }: CampusSpotlightProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const isLoading = projects === null;

  const handleTrackScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const max = track.scrollWidth - track.clientWidth;
    const ratio = max > 0 ? track.scrollLeft / max : 1;
    if (progressRef.current) {
      progressRef.current.style.width = `${Math.min(100, Math.max(0, ratio * 100))}%`;
    }
  };

  const countsByCampus = useMemo(() => {
    const map: Record<string, CampusCounts> = {};
    for (const university of PRESEEDED_UNIVERSITIES) {
      map[university.id] = { roles: 0, projects: 0 };
    }
    for (const project of projects ?? []) {
      if (project.status !== 'Open') continue;
      const key = project.university_id;
      if (!key || !map[key]) continue;
      map[key].projects += 1;
      map[key].roles += project.roles.filter((role) => role.status === 'Open').length;
    }
    return map;
  }, [projects]);

  const { active, others } = useMemo(() => {
    const ranked = [...PRESEEDED_UNIVERSITIES]
      .filter((university) => (countsByCampus[university.id]?.roles ?? 0) > 0)
      .sort((a, b) => {
        const ca = countsByCampus[a.id];
        const cb = countsByCampus[b.id];
        return cb.roles - ca.roles || cb.projects - ca.projects || a.name.localeCompare(b.name);
      })
      .slice(0, 6);

    const activeIds = new Set(ranked.map((university) => university.id));
    const remaining = PRESEEDED_UNIVERSITIES.filter((university) => !activeIds.has(university.id)).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
    return { active: ranked, others: remaining };
  }, [countsByCampus]);

  const visible = expanded ? [...active, ...others] : active.length > 0 ? active : others.slice(0, 6);

  const scrollByCard = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>('[data-campus-card]');
    const step = card ? card.offsetWidth + 16 : track.clientWidth * 0.8;
    track.scrollBy({ left: step * direction, behavior: 'smooth' });
  };

  const summary = isLoading
    ? 'Loading live campus activity…'
    : active.length > 0
      ? `${active.length} campus${active.length === 1 ? '' : 'es'} with the most active recruiting right now.`
      : 'No campus has live roles right now — showing partner campuses.';

  return (
    <section id="campus-carousel" className="container mx-auto max-w-6xl scroll-mt-24 px-4 py-12">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white sm:text-2xl">Campus spotlight</h2>
          <p className="mt-1 text-sm text-slate-400">{summary}</p>
          <div className="mt-3 h-0.5 w-40 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
            <div
              ref={progressRef}
              className="h-full w-0 rounded-full bg-gradient-to-r from-sky-400 to-blue-600 transition-[width] duration-150 ease-out"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setExpanded((value) => !value)} className="sf-btn-secondary text-xs">
            {expanded ? (
              'Show active campuses'
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                View all {PRESEEDED_UNIVERSITIES.length} partner campuses
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            aria-label="Previous campuses"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-sf-border bg-white/[0.03] text-slate-300 transition-[background-color,color,transform] duration-200 hover:bg-white/[0.08] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent active:scale-[0.97]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            aria-label="Next campuses"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-sf-border bg-white/[0.03] text-slate-300 transition-[background-color,color,transform] duration-200 hover:bg-white/[0.08] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent active:scale-[0.97]"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="h-44 animate-pulse rounded-[24px] border border-white/[0.1] bg-sf-surface"
            />
          ))}
        </div>
      ) : (
        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          className="sf-fade-right flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {visible.map((university, index) => {
            const counts = countsByCampus[university.id] ?? { roles: 0, projects: 0 };
            const hasActivity = counts.roles > 0;
            return (
              <button
                key={university.id}
                type="button"
                data-campus-card
                onClick={() => onSelectCampus(university.id)}
                aria-label={`Filter the board to ${university.name}`}
                className="group w-full shrink-0 snap-start overflow-hidden rounded-[24px] border border-white/[0.1] bg-sf-surface text-left sf-card-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)]"
              >
                <div className="relative h-24">
                  <CampusScene variant={(index % 6) as CampusVariant} className="h-full w-full" scrim={false} />
                  <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-slate-950/85 to-transparent" />
                  <span className="absolute left-3 top-3 inline-flex items-center rounded-lg border border-white/20 bg-slate-950/70 px-2.5 py-1 text-xs font-bold tracking-wide text-white backdrop-blur-md">
                    {university.short_name}
                  </span>
                  {!hasActivity && (
                    <span className="absolute right-3 top-3 rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-200">
                      Coming soon
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="truncate text-base font-bold leading-snug text-white" title={university.name}>
                    {university.name}
                  </h3>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {university.city}
                  </p>
                  <p className={`mt-2 text-xs font-semibold ${hasActivity ? 'text-emerald-300' : 'text-slate-400'}`}>
                    {counts.roles > 0
                      ? `${counts.roles} open role${counts.roles === 1 ? '' : 's'} · ${counts.projects} active project${counts.projects === 1 ? '' : 's'}`
                      : counts.projects > 0
                        ? `0 open roles · ${counts.projects} active project${counts.projects === 1 ? '' : 's'}`
                        : 'No live roles yet'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
