'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, RotateCcw, Sparkles } from 'lucide-react';
import { POPULAR_CAMPUS_SKILLS } from '@/lib/matchmaking';

interface MatchQuizProps {
  /** Skills already applied (profile or a previous quiz run). */
  appliedSkills: string[];
  /** True when the selection comes from a signed-in profile. */
  fromProfile: boolean;
  onChange: (skills: string[]) => void;
  /** Reorder the board by fit and jump to it. */
  onSeeMatches?: () => void;
}

const QUIZ_SKILLS = [
  'Figma',
  'UI/UX Design',
  'React',
  'Next.js',
  'TypeScript',
  'Python',
  'Tailwind CSS',
  'Data Analysis (SQL, Pandas)',
  'Machine Learning / AI',
  'Computer Vision (OpenCV)',
  'Graphic Design (Photoshop/Illustrator)',
  'Video Editing (Premiere/After Effects)',
  'Content Writing & Copywriting',
  'Social Media Management (TikTok, IG)',
  'Public Relations & Sponsorship',
  'Financial Modeling & Budgeting',
  'Event Logistics & Operations',
  'Project Management (Agile/Scrum)',
  'Embedded Systems (C/C++, Arduino)',
  'Pitch Deck & Presentation',
  'Wireframing & Prototyping',
  'Search Engine Optimization (SEO)',
  'Power BI / Tableau',
  'Public Speaking / MC',
].filter((skill) => POPULAR_CAMPUS_SKILLS.includes(skill));

export function MatchQuiz({ appliedSkills, fromProfile, onChange, onSeeMatches }: MatchQuizProps) {
  const [selected, setSelected] = useState<string[]>(appliedSkills);
  const [showAll, setShowAll] = useState(false);

  const visibleSkills = showAll ? QUIZ_SKILLS : QUIZ_SKILLS.slice(0, 8);

  const summary = useMemo(() => {
    if (selected.length === 0) return 'Pick a few skills to rank roles by fit.';
    return `${selected.length} skill${selected.length === 1 ? '' : 's'} selected — matches update live.`;
  }, [selected.length]);

  const toggle = (skill: string) => {
    setSelected((current) => {
      const next = current.includes(skill)
        ? current.filter((item) => item !== skill)
        : [...current, skill].slice(0, 8);
      onChange(next);
      return next;
    });
  };

  const clear = () => {
    setSelected([]);
    onChange([]);
  };

  const scrollToMatches = () => {
    if (onSeeMatches) {
      onSeeMatches();
      return;
    }
    const board = document.getElementById('opportunities-board');
    board?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section id="match-quiz" className="container mx-auto max-w-6xl scroll-mt-24 px-4 py-12">
      <div className="rounded-2xl border border-sf-border bg-sf-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="flex items-center gap-2 text-xl font-bold text-white sm:text-2xl">
              <Sparkles className="h-5 w-5 text-sky-400" aria-hidden="true" />
              Match quiz
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Tell us what you are good at and every role gets a fit score. Takes about 30 seconds.
            </p>
          </div>
          {selected.length > 0 && (
            <button type="button" onClick={clear} className="sf-btn-secondary text-xs">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </button>
          )}
        </div>

        <ul className="mt-6 flex flex-wrap gap-2">
          {visibleSkills.map((skill) => {
            const isSelected = selected.includes(skill);
            return (
              <li key={skill}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggle(skill)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    isSelected
                      ? 'border-sky-500/40 bg-sky-500/15 text-sky-100'
                      : 'border-sf-border bg-white/[0.03] text-slate-300 hover:border-slate-600 hover:text-white'
                  }`}
                >
                  {isSelected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  {skill}
                </button>
              </li>
            );
          })}
        </ul>

        {QUIZ_SKILLS.length > 8 && (
          <button
            type="button"
            onClick={() => setShowAll((value) => !value)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 transition-transform duration-150 hover:bg-white/10 hover:text-white active:scale-[0.97]"
          >
            {showAll ? 'Show fewer skills' : `+ Show ${QUIZ_SKILLS.length - 8} more skills`}
          </button>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-sf-border pt-5">
          <p className="text-xs text-slate-400" aria-live="polite">
            {fromProfile ? 'Using the skills saved on your profile. ' : ''}
            {summary}
          </p>
          <button type="button" onClick={scrollToMatches} className="sf-btn-primary text-sm">
            See matching roles
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
