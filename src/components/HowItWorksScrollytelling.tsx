'use client';

import React from 'react';
import { ArrowDown, CheckCircle2, GraduationCap, Send, Sparkles } from 'lucide-react';
import { HairlineCard } from '@/components/ui/hairline-primitives';
import { BlurFade } from '@/components/ui/magic-primitives';
import { LivePulseDot } from '@/components/ui/uiverse-micro';

const STEPS = [
  {
    title: 'Verify your campus',
    body: 'Sign in with a .ac.id or .edu email so every profile maps to a real student.',
    icon: GraduationCap,
  },
  {
    title: 'Build your skill profile',
    body: 'Add your major, cohort, and the skills you actually want to use this semester.',
    icon: Sparkles,
  },
  {
    title: 'Apply or post a role',
    body: 'Pitch a team in 30 seconds, or post an open role and review the matches.',
    icon: Send,
  },
];

export function HowItWorksScrollytelling() {
  return (
    <section id="how-it-works" className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
      <div className="container mx-auto max-w-6xl scroll-mt-24 px-4 py-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
              <LivePulseDot tone="emerald" />
              03 / How it works
            </p>
            <h2 className="mt-2 text-3xl font-black tracking-[-0.045em] text-[var(--text-primary)] sm:text-4xl">
              From verified to building.
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Three steps from a verified account to a working team.
            </p>
          </div>
          <a
            href="#opportunities-board"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            Skip to projects
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
          <div className="space-y-3">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <BlurFade key={step.title} delay={index * 0.08}>
                  <HairlineCard innerClassName="p-5">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--sf-action)]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold tabular-nums text-[var(--text-muted)]">
                            0{index + 1}
                          </span>
                          <LivePulseDot tone={index === 0 ? 'emerald' : 'amber'} />
                        </div>
                        <h3 className="mt-1 text-sm font-bold text-[var(--text-primary)]">
                          {step.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {step.body}
                        </p>
                      </div>
                    </div>
                  </HairlineCard>
                </BlurFade>
              );
            })}
          </div>

          <BlurFade delay={0.16}>
            <HairlineCard
              className="lg:sticky lg:top-24"
              innerClassName="overflow-hidden p-0"
            >
              <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-5 py-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Your campus launch sequence
                </p>
              </div>
              <div className="space-y-3 p-5">
                {[
                  ['Campus verified', 'ac.id identity matched'],
                  ['Skill profile live', 'Match score ready'],
                  ['Squad request sent', 'Project lead notified'],
                ].map(([title, body], index) => (
                  <div
                    key={title}
                    className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                  >
                    <CheckCircle2
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        index === 2 ? 'text-[var(--sf-gold)]' : 'text-[var(--sf-emerald)]'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs font-bold text-[var(--text-primary)]">{title}</p>
                      <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{body}</p>
                    </div>
                  </div>
                ))}
                <div className="rounded-xl border border-[var(--sf-action)]/25 bg-[var(--sf-action)]/[0.06] p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--text-primary)]">
                    <Sparkles className="h-3.5 w-3.5 text-[var(--sf-action)]" />
                    No cold applications
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    Every pitch arrives with a real skill match, campus context, and a clear next step.
                  </p>
                </div>
              </div>
            </HairlineCard>
          </BlurFade>
        </div>
      </div>
    </section>
  );
}
