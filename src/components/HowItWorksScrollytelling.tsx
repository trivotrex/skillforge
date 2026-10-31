'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  Check,
  CheckCircle2,
  Mail,
  PlusCircle,
  Rocket,
  UserRoundPlus,
} from 'lucide-react';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { glideToY } from '@/lib/motion';

const STEPS = [
  {
    title: 'Verify campus email',
    body: 'Use your campus email to join.',
    icon: Mail,
  },
  {
    title: 'Build a skill profile',
    body: 'Add your major, cohort, and the skills that fit.',
    icon: UserRoundPlus,
  },
  {
    title: 'Apply or post',
    body: 'Pitch a role, or post a project of your own.',
    icon: Rocket,
  },
];

const PROFILE_SKILLS = ['Figma', 'UI/UX Design', 'Wireframing & Prototyping', 'Design Systems', 'Motion Graphics'];

const EASE = 'transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]';

/** One visual scene, shared by the pinned stage and the stacked fallback. */
function SceneContent({ step, active }: { step: number; active: boolean }) {
  if (step === 0) {
    return (
      <div className="w-full rounded-2xl border border-white/[0.1] bg-sf-surface p-6">
        <span className="flex items-center gap-2 text-xs font-semibold text-slate-400">
          <Mail className="h-4 w-4 text-sky-300" aria-hidden="true" />
          Campus email
        </span>
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-white/[0.12] bg-slate-950/60 px-3 py-2.5">
          <span className="text-sm font-medium text-slate-200">nadia@ui.ac.id</span>
          <span
            className={`ml-auto inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white ${EASE} ${
              active ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
            }`}
          >
            <Check className="h-3 w-3" aria-hidden="true" />
          </span>
        </div>
        <div
          className={`mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-200 ${EASE} ${
            active ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          ✓ Verified Campus Badge
        </div>
        <p className="mt-3 text-sm text-slate-300">Use your campus email to join.</p>
      </div>
    );
  }

  if (step === 1) {
    return (
      <div className="w-full rounded-2xl border border-white/[0.1] bg-sf-surface p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-tr from-sky-500 to-indigo-600 text-base font-black text-white">
            N
          </span>
          <div>
            <p className="text-sm font-bold text-white">Nadia Salsabila</p>
            <p className="text-xs text-slate-400">Visual Communication Design · 2023</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {PROFILE_SKILLS.slice(0, 3).map((skill, index) => (
            <span
              key={skill}
              style={{ transitionDelay: active ? `${index * 70}ms` : '0ms' }}
              className={`rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-200 ${EASE} ${
                active ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
              }`}
            >
              {skill}
            </span>
          ))}
          {PROFILE_SKILLS.length > 3 && (
            <span
              style={{ transitionDelay: active ? '210ms' : '0ms' }}
              className={`rounded-lg border border-white/[0.08] bg-white/[0.02] px-2.5 py-1 text-xs font-semibold text-slate-400 ${EASE} ${
                active ? 'opacity-100' : 'opacity-0'
              }`}
            >
              +{PROFILE_SKILLS.length - 3}
            </span>
          )}
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
          <div className={`h-full rounded-full bg-sky-500 ${EASE} ${active ? 'w-4/5' : 'w-0'}`} />
        </div>
      </div>
    );
  }

  return (
    <div className="grid w-full gap-3 sm:grid-cols-[1.25fr_0.75fr]">
      <div className="rounded-2xl border border-white/[0.1] bg-sf-surface p-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">Open role</p>
        <p className="mt-1 text-sm font-bold text-white">Frontend Engineer</p>
        <p className="text-xs text-slate-400">Drone Telemetry Dashboard</p>
        <div className="mt-2 flex flex-wrap gap-1">
          {['Next.js', 'TypeScript', '+1'].map((skill) => (
            <span key={skill} className="rounded-md border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-slate-300">
              {skill}
            </span>
          ))}
        </div>
        <span
          className={`mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-white transition-[background-color,box-shadow,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            active ? 'bg-blue-600 shadow-[0_0_30px_rgba(37,99,235,0.45)]' : 'bg-slate-800 text-slate-400'
          }`}
        >
          Apply for this role
        </span>
      </div>
      <div className="flex flex-col justify-center rounded-2xl border border-dashed border-white/[0.12] bg-slate-950/40 p-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.12] bg-white/5 text-sky-300">
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
        </span>
        <p className="mt-2 text-sm font-bold text-white">Post a project</p>
        <p className="mt-1 text-xs text-slate-400">Open a role in minutes.</p>
      </div>
    </div>
  );
}

function StackedLayout({ className = '' }: { className?: string }) {
  return (
    <div className={`container mx-auto max-w-5xl px-4 py-14 ${className}`}>
      <h2 className="text-xl font-bold text-white sm:text-2xl">How it works</h2>
      <p className="mt-1 max-w-2xl text-sm text-slate-400">Three steps from a verified account to a working team.</p>
      <span
        aria-hidden="true"
        className="sf-heading-underline mt-3 block h-0.5 w-16 origin-left rounded-full bg-gradient-to-r from-sky-400 to-blue-600"
      />
      <div className="mt-8 space-y-6">
        {STEPS.map(({ title, body, icon: Icon }, index) => (
          <ScrollReveal key={title} delay={index * 80}>
            <div className="rounded-2xl border border-white/[0.1] bg-sf-surface p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-sky-400/40 bg-sky-500/15 text-sm font-bold text-sky-200">
                  {index + 1}
                </span>
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-bold text-white">
                    <Icon className="h-4 w-4 text-sky-300" aria-hidden="true" />
                    {title}
                  </p>
                  <p className="text-xs text-slate-400">{body}</p>
                </div>
              </div>
              <div className="mt-4">
                <SceneContent step={index} active />
              </div>
            </div>
          </ScrollReveal>
        ))}
      </div>
    </div>
  );
}

/**
 * Phase 2: contained 3-step scrollytelling. The desktop track is 240vh and the
 * stage pins for ~1.4 screens of scrub; mobile and reduced motion get a plain
 * stacked layout with no pin.
 */
export function HowItWorksScrollytelling() {
  const { reduced } = useMotionPreference();
  const trackRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const track = trackRef.current;
    if (!track) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = track.getBoundingClientRect();
      const range = Math.max(1, rect.height - window.innerHeight);
      const progress = Math.min(1, Math.max(0, (80 - rect.top) / range));
      const nextActive = progress < 1 / 3 ? 0 : progress < 2 / 3 ? 1 : 2;
      setActive((previous) => (previous === nextActive ? previous : nextActive));
      if (fillRef.current) fillRef.current.style.transform = `scaleY(${progress})`;
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [reduced]);

  const scrollToStep = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track) return;
      if (reduced) {
        document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'auto', block: 'start' });
        return;
      }
      const rect = track.getBoundingClientRect();
      const pinStart = window.scrollY + rect.top - 80;
      const range = Math.max(1, rect.height - window.innerHeight);
      const target = index === 0 ? 0.02 : index === 1 ? 0.5 : 0.98;
      glideToY(pinStart + range * target, { reduced });
    },
    [reduced]
  );

  return (
    <section id="how-it-works" className="relative scroll-mt-24 border-t border-white/[0.06]">
      {reduced ? (
        <StackedLayout />
      ) : (
        <>
          {/* Desktop pinned scrollytelling */}
          <div className="hidden md:block">
            <div ref={trackRef} className="relative md:h-[180vh]">
              <div className="md:sticky md:top-20 md:h-[calc(100vh-5rem)]">
                <div className="container mx-auto flex h-full max-w-6xl flex-col px-4 py-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-bold text-white sm:text-2xl">How it works</h2>
                      <p className="mt-1 text-sm text-slate-400">Verify, profile, then build — scrub to follow the story.</p>
                    </div>
                    <a href="#opportunities-board" className="sf-btn-secondary text-xs">
                      Skip to projects
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </div>

                  <div className="mt-5 grid min-h-0 flex-1 gap-8 rounded-[28px] border border-white/[0.08] bg-slate-950/30 p-5 sm:p-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-12">
                    {/* Left: pinned steps + progress line */}
                    <div className="relative flex flex-col justify-center">
                      <div className="relative pl-9">
                        <div aria-hidden="true" className="absolute bottom-0 left-3 top-0 w-0.5 rounded-full bg-white/10" />
                        <div
                          ref={fillRef}
                          aria-hidden="true"
                          style={{ transform: 'scaleY(0)' }}
                          className="absolute bottom-0 left-3 top-0 w-0.5 origin-top rounded-full bg-gradient-to-b from-sky-400 to-blue-600"
                        />
                        <ol className="space-y-7">
                          {STEPS.map(({ title, body, icon: Icon }, index) => {
                            const isActive = index === active;
                            return (
                              <li key={title}>
                                <button
                                  type="button"
                                  onClick={() => scrollToStep(index)}
                                  aria-current={isActive ? 'step' : undefined}
                                  className="group flex w-full items-start gap-4 text-left"
                                >
                                  <span
                                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-[border-color,background-color,color] duration-300 ${
                                      isActive
                                        ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                                        : 'border-white/[0.12] bg-slate-950/60 text-slate-400'
                                    }`}
                                  >
                                    <Icon className="h-4 w-4" aria-hidden="true" />
                                  </span>
                                  <span>
                                    <span
                                      className={`block text-sm font-bold transition-colors duration-300 ${
                                        isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                                      }`}
                                    >
                                      {title}
                                    </span>
                                    <span
                                      className={`mt-1 block text-xs transition-colors duration-300 ${
                                        isActive ? 'text-slate-300' : 'text-slate-400'
                                      }`}
                                    >
                                      {body}
                                    </span>
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ol>
                      </div>
                    </div>

                    {/* Right: scrubbed scenes */}
                    <div className="relative h-full min-h-[300px]">
                      {[0, 1, 2].map((step) => {
                        const isActive = step === active;
                        return (
                          <div
                            key={step}
                            aria-hidden={!isActive}
                            className={`absolute inset-0 flex items-center justify-center ${EASE} ${
                              isActive
                                ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
                                : 'pointer-events-none translate-y-3 scale-[0.98] opacity-0'
                            }`}
                          >
                            <SceneContent step={step} active={isActive} />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile: no pin, stacked with entry fades */}
          <div className="md:hidden">
            <StackedLayout />
          </div>
        </>
      )}
    </section>
  );
}
