'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ScrollReveal } from '@/components/ScrollReveal';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { dataService } from '@/lib/supabaseClient';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { computeOpenBoardCounts } from '@/lib/boardCounts';
import {
  Sparkles,
  ShieldCheck,
  Target,
  ArrowRight,
  Building2,
  MailCheck,
  Handshake,
  Rocket,
} from 'lucide-react';

const STAGES = [
  {
    icon: MailCheck,
    title: 'Verify',
    body: 'Sign up with a recognised .ac.id or .edu address. Disposable providers are blocked, so every profile maps to a real campus.',
  },
  {
    icon: Handshake,
    title: 'Match',
    body: 'Add your major, cohort, and skills. Browse roles with an honest overlap score, then pitch the teams that fit.',
  },
  {
    icon: Rocket,
    title: 'Build',
    body: 'Once a lead shortlists or accepts you, contact unlocks and you coordinate directly — WhatsApp or an in-app thread.',
  },
];

export default function AboutPage() {
  // Null until the live board arrives: never show a seed or partial total.
  const [stats, setStats] = useState<{ roles: number; cross: number } | null>(null);

  useEffect(() => {
    let active = true;
    dataService
      .getProjects()
      .then((projects) => {
        if (!active) return;
        setStats({
          roles: computeOpenBoardCounts(projects).roles,
          cross: projects.filter((project) => project.status === 'Open' && project.is_cross_campus).length,
        });
      })
      .catch(() => {
        // Leave stats null rather than inventing a count.
      });
    return () => {
      active = false;
    };
  }, []);

  const statValue = (value: number | undefined) =>
    value === undefined ? (
      <span className="inline-block h-8 w-10 animate-pulse rounded bg-white/10" aria-hidden="true" />
    ) : (
      value
    );

  return (
    <div className="flex-1 pb-16 bg-[#0a0f1d] min-h-screen text-slate-100">
      <PageHeroHeader
        badge="About SkillForge"
        badgeIcon={Building2}
        title="Bridging campus talent and real student projects."
        subtitle="SkillForge is Indonesia's campus-first recruitment and skill-matching platform for undergraduate builders, UKM organizers, and hackathon teams."
        stats={[
          { label: 'Verified campuses', value: PRESEEDED_UNIVERSITIES.length },
          { label: 'Open roles', value: statValue(stats?.roles) },
          { label: 'Cross-campus teams', value: statValue(stats?.cross) },
        ]}
        accentVariant={1}
      />

      <main className="container mx-auto max-w-5xl px-4 py-14 space-y-14">
        {/* Network stats strip */}
        <ScrollReveal>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { label: 'Verified campuses', value: PRESEEDED_UNIVERSITIES.length },
              { label: 'Open roles right now', value: statValue(stats?.roles) },
              { label: 'Cross-campus teams', value: statValue(stats?.cross) },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-white/[0.1] bg-sf-surface p-5">
                <span className="block text-3xl font-extrabold tabular-nums text-white">{stat.value}</span>
                <span className="mt-1 block text-xs font-medium text-slate-400">{stat.label}</span>
              </div>
            ))}
          </div>
        </ScrollReveal>

        {/* Values */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {[
            { icon: Building2, title: 'Verified Campus Network', body: 'Domain-verified student profiles across UI, ITB, BINUS, UGM, UNAIR, UB, and partner colleges prevent spam and protect student trust.' },
            { icon: Sparkles, title: 'Smart Matchmaking', body: 'Skill compatibility scores technical and soft skills against position requirements, showing candidates where they fit best.' },
            { icon: ShieldCheck, title: 'Privacy-Safe Messaging', body: 'Contact channels and project threads unlock only once a candidate is shortlisted or accepted, eliminating unsolicited outreach.' },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-2xl border border-white/[0.1] bg-sf-surface p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.12] bg-white/5 text-sky-300">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-3 text-base font-bold text-white">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{body}</p>
            </div>
          ))}
        </div>

        {/* Timeline */}
        <ScrollReveal>
          <div>
            <h2 className="text-xl font-bold text-white sm:text-2xl">From classroom to shipped product</h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-400">
              Three stages, the same loop every semester.
            </p>
            <ol className="mt-8 grid gap-5 md:grid-cols-3">
              {STAGES.map(({ icon: Icon, title, body }, index) => (
                <li key={title} className="relative rounded-2xl border border-white/[0.1] bg-sf-surface p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-300">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs tabular-nums text-slate-500">{String(index + 1).padStart(2, '0')}</span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-white">{title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{body}</p>
                  {index < STAGES.length - 1 && (
                    <span aria-hidden="true" className="absolute -right-3 top-1/2 hidden h-px w-6 bg-white/15 md:block" />
                  )}
                </li>
              ))}
            </ol>
          </div>
        </ScrollReveal>

        {/* Closing CTA */}
        <ScrollReveal>
          <div className="rounded-3xl border border-white/[0.12] bg-gradient-to-br from-blue-950/60 to-slate-900/80 p-8 sm:p-10">
            <Target className="h-6 w-6 text-sky-300" aria-hidden="true" />
            <h2 className="mt-3 text-2xl font-black tracking-[-0.02em] text-white sm:text-3xl">
              Ready to find your campus co-founders?
            </h2>
            <p className="mt-2 max-w-xl text-sm text-slate-300">
              Browse live roles or open the talent directory and start a conversation.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href="/" className="sf-btn-primary text-sm">
                Explore the board
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/talent" className="sf-btn-secondary text-sm">
                Browse student directory
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </main>
    </div>
  );
}
