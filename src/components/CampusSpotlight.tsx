'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, MapPin, Plus } from 'lucide-react';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { CampusScene, type CampusVariant } from '@/components/campus/CampusScene';

const ACTIVE_CAMPUS_IDS = ['univ-ui', 'univ-itb', 'univ-ugm', 'univ-its', 'univ-binus', 'univ-unair'];

export function CampusSpotlight() {
  const trackRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);

  const handleTrackScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const max = track.scrollWidth - track.clientWidth;
    const ratio = max > 0 ? track.scrollLeft / max : 1;
    if (progressRef.current) {
      progressRef.current.style.width = `${Math.min(100, Math.max(0, ratio * 100))}%`;
    }
  };

  const { active, others } = useMemo(() => {
    const activeList = ACTIVE_CAMPUS_IDS.map((id) => PRESEEDED_UNIVERSITIES.find((u) => u.id === id)).filter(
      (u): u is (typeof PRESEEDED_UNIVERSITIES)[number] => Boolean(u)
    );
    const remaining = PRESEEDED_UNIVERSITIES.filter((u) => !ACTIVE_CAMPUS_IDS.includes(u.id)).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
    return { active: activeList, others: remaining };
  }, []);

  const visible = expanded ? [...active, ...others] : active;

  const scrollByCard = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>('[data-campus-card]');
    const step = card ? card.offsetWidth + 16 : track.clientWidth * 0.8;
    track.scrollBy({ left: step * direction, behavior: 'smooth' });
  };

  return (
    <section id="campus-carousel" className="container mx-auto max-w-6xl scroll-mt-24 px-4 py-12">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white sm:text-2xl">Campus spotlight</h2>
          <p className="mt-1 text-sm text-slate-400">
            {expanded ? 'All partner campuses, A–Z.' : 'Six campuses with the most active recruiting right now.'}
          </p>
          <div className="mt-3 h-0.5 w-40 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
            <div
              ref={progressRef}
              className="h-full w-0 rounded-full bg-gradient-to-r from-sky-400 to-blue-600 transition-[width] duration-150 ease-out"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            className="sf-btn-secondary text-xs"
          >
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
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-sf-border bg-white/[0.03] text-slate-300 transition-all duration-200 hover:bg-white/[0.08] hover:text-white active:scale-[0.97]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            aria-label="Next campuses"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-sf-border bg-white/[0.03] text-slate-300 transition-all duration-200 hover:bg-white/[0.08] hover:text-white active:scale-[0.97]"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        onScroll={handleTrackScroll}
        className="sf-fade-x flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {visible.map((university, index) => (
          <article
            key={university.id}
            data-campus-card
            className="group w-[78%] shrink-0 snap-start overflow-hidden rounded-[24px] border border-white/[0.1] bg-sf-surface transition-all duration-200 hover:-translate-y-1.5 hover:scale-[1.01] hover:border-blue-400/55 hover:bg-slate-900/90 hover:shadow-[0_20px_40px_-15px_rgba(59,130,246,0.28)] sm:w-[46%] lg:w-[30%]"
          >
            <div className="relative h-24">
              <CampusScene variant={(index % 6) as CampusVariant} className="h-full w-full" scrim={false} />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-slate-950/85 to-transparent" />
              <span className="absolute left-3 top-3 inline-flex items-center rounded-lg border border-white/20 bg-slate-950/70 px-2.5 py-1 text-xs font-bold tracking-wide text-white backdrop-blur-md">
                {university.short_name}
              </span>
            </div>
            <div className="p-4">
              <h3 className="text-base font-bold leading-snug text-white">{university.name}</h3>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {university.city}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
