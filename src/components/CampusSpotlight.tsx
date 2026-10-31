'use client';

import React, { useRef } from 'react';
import { ArrowLeft, ArrowRight, MapPin } from 'lucide-react';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';

export function CampusSpotlight() {
  const trackRef = useRef<HTMLDivElement>(null);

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
            Verified student communities across Indonesian universities.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            aria-label="Previous campuses"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-sf-border bg-white/[0.03] text-slate-300 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            aria-label="Next campuses"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-sf-border bg-white/[0.03] text-slate-300 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {PRESEEDED_UNIVERSITIES.map((university) => (
          <article
            key={university.id}
            data-campus-card
            className="w-[78%] shrink-0 snap-start rounded-2xl border border-sf-border bg-sf-surface p-5 sm:w-[46%] lg:w-[30%]"
          >
            <span className="inline-flex items-center rounded-lg border border-sf-border bg-white/[0.03] px-2.5 py-1 text-xs font-bold tracking-wide text-slate-200">
              {university.short_name}
            </span>
            <h3 className="mt-4 text-base font-bold leading-snug text-white">{university.name}</h3>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {university.city}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
