'use client';

import React from 'react';
import Link from 'next/link';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { StickyToc, type TocSection } from '@/components/ui/StickyToc';
import { ShieldCheck, Lock, Mail, EyeOff, UserCheck } from 'lucide-react';

const SECTIONS: TocSection[] = [
  { id: 'privacy-verification', title: '1. Campus email verification' },
  { id: 'privacy-contact', title: '2. Contact reveal rules' },
  { id: 'privacy-storage', title: '3. Data & storage' },
  { id: 'privacy-rights', title: '4. Your rights' },
];

const TLDR = [
  {
    icon: EyeOff,
    title: 'Your number stays sealed',
    body: 'Phone and WhatsApp details are never public and never visible to people you have not shortlisted or accepted.',
  },
  {
    icon: ShieldCheck,
    title: '.ac.id & .edu only',
    body: 'Verified academic domains keep the network real. Disposable and throwaway providers are blocked.',
  },
  {
    icon: Lock,
    title: 'Unlock on decision',
    body: 'Contact and threads open only when a lead shortlists or accepts you — no cold outreach.',
  },
];

export default function PrivacyPage() {
  return (
    <div className="flex-1 pb-16 bg-[var(--bg-canvas)] min-h-screen text-slate-100">
      <PageHeroHeader
        badge="Privacy Policy · Last updated October 2026"
        badgeIcon={ShieldCheck}
        title="Student data & contact privacy."
        subtitle="A short, plain-English summary followed by the full policy. Nothing here is buried in legalese."
        accentVariant={5}
      />

      <main className="container mx-auto max-w-6xl px-4 py-14">
        {/* TL;DR strip */}
        <div className="grid gap-4 sm:grid-cols-3">
          {TLDR.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-2xl border border-white/[0.1] bg-sf-surface p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-sm font-bold text-white">{title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{body}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,220px)_minmax(0,1fr)]">
          <StickyToc sections={SECTIONS} />

          <div className="space-y-4">
            <section id="privacy-verification" className="scroll-mt-24 rounded-2xl border border-white/[0.1] bg-sf-surface p-6 sm:p-7">
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <Mail className="h-5 w-5 text-sky-400" aria-hidden="true" />
                1. Campus email domain verification
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                SkillForge verifies identity using recognised university domains (.ac.id, .edu). Disposable email
                services are blocked to preserve authenticity across projects. Your academic email is used only for
                account recovery and transactional project notifications.
              </p>
            </section>

            <section id="privacy-contact" className="scroll-mt-24 rounded-2xl border border-white/[0.1] bg-sf-surface p-6 sm:p-7">
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <EyeOff className="h-5 w-5 text-indigo-400" aria-hidden="true" />
                2. Anti-leak contact reveal
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Your WhatsApp number, Telegram handle, and phone contact are sealed from public view. Direct contact
                channels and project threads unlock only when:
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs text-slate-400">
                <li>A project creator marks your application as <strong className="text-slate-200">Shortlisted</strong> or <strong className="text-slate-200">Accepted</strong>.</li>
                <li>You accept a project lead&apos;s direct collaboration invitation.</li>
              </ul>
            </section>

            <section id="privacy-storage" className="scroll-mt-24 rounded-2xl border border-white/[0.1] bg-sf-surface p-6 sm:p-7">
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <Lock className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                3. Data encryption & storage
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                SkillForge is powered by Supabase with Row Level Security policies enforcing tenant isolation.
                Application pitches, member applications, and project communications are accessible solely to the
                project author and the authenticated candidate.
              </p>
            </section>

            <section id="privacy-rights" className="scroll-mt-24 rounded-2xl border border-white/[0.1] bg-sf-surface p-6 sm:p-7">
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <UserCheck className="h-5 w-5 text-amber-400" aria-hidden="true" />
                4. Your rights & account deletion
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                You control your profile. Toggle availability, update skill tags, or permanently delete your account
                and associated records in the{' '}
                <Link href="/settings" className="font-semibold text-sky-400 underline underline-offset-2">
                  Settings Center
                </Link>
                .
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
