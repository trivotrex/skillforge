'use client';

import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowDown,
  ArrowRight,
  Check,
  CheckCircle2,
  GraduationCap,
  Mail,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { HairlineCard } from '@/components/ui/hairline-primitives';
import { CampusStamp } from '@/components/ui/CampusStamp';
import { INITIAL_VOUCHES, computeTrustSummary } from '@/lib/vouch';
import { useLanguage } from '@/context/LanguageContext';

const SAMPLE_VOUCH_SUMMARY = computeTrustSummary(
  INITIAL_VOUCHES.filter((v) => v.vouchee_id === 'user-demo-1'),
  ['Next.js', 'TypeScript', 'Tailwind CSS', 'PostgreSQL / Supabase']
);

export function HowItWorksScrollytelling() {
  const { isId } = useLanguage();
  const reduced = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);

  const steps = isId
    ? [
        {
          id: 'verify',
          tabLabel: 'Verifikasi',
          title: 'Verifikasi kampus kamu',
          body: 'Masuk dengan email .ac.id atau .edu agar setiap profil terhubung ke mahasiswa asli.',
          icon: GraduationCap,
        },
        {
          id: 'vouch',
          tabLabel: 'Profil',
          title: 'Bangun profil skill kamu',
          body: 'Tambahkan jurusan, angkatan, dan skill yang divouch rekan agar tim melihat Skor Kepercayaanmu.',
          icon: ShieldCheck,
        },
        {
          id: 'apply',
          tabLabel: 'Lamar',
          title: 'Lamar atau buka peran',
          body: 'Kirim pengajuan singkat dengan kecocokan skill langsung dan buka obrolan tim saat terpilih.',
          icon: Send,
        },
      ]
    : [
        {
          id: 'verify',
          tabLabel: 'Verify',
          title: 'Verify your campus',
          body: 'Sign in with a .ac.id or .edu email so every profile maps to a verified student.',
          icon: GraduationCap,
        },
        {
          id: 'vouch',
          tabLabel: 'Profile',
          title: 'Build your skill profile',
          body: 'Add your major, cohort, and peer-vouched skills so teams see your Trust Score.',
          icon: ShieldCheck,
        },
        {
          id: 'apply',
          tabLabel: 'Apply',
          title: 'Apply or post a role',
          body: 'Send a 30-second pitch with your skill match and unlock squad chat on shortlist.',
          icon: Send,
        },
      ];

  return (
    <section id="how-it-works" className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
      <div className="container mx-auto max-w-7xl scroll-mt-24 px-4 py-10 sm:px-6 md:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="max-w-[22ch] text-balance text-2xl font-medium tracking-tight text-[var(--text-primary)] sm:text-4xl">
              {isId ? 'Cara kerja pencocokan kampus' : 'How campus matching works'}
            </h2>
            <p className="mt-1.5 text-pretty text-sm text-[var(--text-secondary)] sm:mt-2">
              {isId
                ? 'Verifikasi email mahasiswa kamu, tambahkan skill yang ingin dipakai, lalu lamar ke peran terbuka.'
                : 'Verify your student email, add the skills you want to use, then apply to an open role.'}
            </p>
          </div>
          <a
            href="#opportunities-board"
            className="sf-btn-secondary h-11 pl-3.5 pr-3 text-xs sm:h-9"
          >
            {isId ? 'Lihat proyek' : 'Skip to projects'}
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        {/* Mobile compact 3-step segmented tabs (< lg) with interruptible layoutId indicator */}
        <div
          className="mt-5 grid grid-cols-3 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-1 lg:hidden"
          role="tablist"
          aria-label={isId ? 'Langkah cara kerja' : 'How it works steps'}
        >
          {steps.map((step, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={step.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveIndex(index)}
                className={`relative flex min-h-[44px] items-center justify-center rounded-lg px-3 py-2 text-center transition-colors ${
                  isActive
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="how-it-works-mobile-tab"
                    transition={
                      reduced
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 34 }
                    }
                    className="absolute inset-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xs"
                  />
                )}
                <span className="relative z-10 line-clamp-1 text-xs font-semibold">
                  {step.tabLabel}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid gap-6 lg:mt-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
          <div className="hidden space-y-3 lg:block">
            {steps.map((step, index) => {
              const Icon = step.icon;
              const isActive = index === activeIndex;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-pressed={isActive}
                  className={`w-full rounded-2xl border p-5 text-left transition-colors active:scale-[0.99] ${
                    isActive
                      ? 'border-[var(--sf-action)]/45 bg-[var(--bg-surface)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                        isActive
                          ? 'border-[var(--sf-action)]/35 bg-[var(--sf-action)]/12 text-[var(--sf-action)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-[var(--text-primary)]">
                        {step.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {step.body}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <HairlineCard className="lg:sticky lg:top-20" innerClassName="p-5 sm:p-6">
            {activeIndex === 0 && (
              <div key="verify" className="sf-tab-enter space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {isId ? 'Verifikasi email kampus' : 'Campus email verification'}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--sf-emerald-soft)]">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {isId ? '.ac.id Terverifikasi' : 'Verified .ac.id'}
                  </span>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 space-y-3">
                  <div className="flex min-w-0 items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 text-sm font-medium text-[var(--text-primary)]">
                    <Mail className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                    <span className="truncate">nadia.putri@ui.ac.id</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/10 px-3 py-2.5 text-xs">
                    <span className="inline-flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                      <CheckCircle2 className="h-4 w-4 text-[var(--sf-emerald-soft)]" aria-hidden="true" />
                      Universitas Indonesia (UI)
                    </span>
                    <span className="font-semibold text-[var(--sf-emerald-soft)]">
                      {isId ? 'Terdeteksi' : 'Detected'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                    <span>{isId ? 'Verifikasi OTP 6 digit' : '6-digit OTP verification'}</span>
                    <span className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                      482 910
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeIndex === 1 && (
              <div key="vouch" className="sf-tab-enter space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {isId ? 'Profil mahasiswa terverifikasi' : 'Verified student profile'}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/10 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--sf-emerald-soft)]">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {isId
                      ? `${SAMPLE_VOUCH_SUMMARY.trustScore ?? 96}% Skor Kepercayaan (${SAMPLE_VOUCH_SUMMARY.vouchCount} vouch)`
                      : `${SAMPLE_VOUCH_SUMMARY.trustScore ?? 96}% Trust Score (${SAMPLE_VOUCH_SUMMARY.vouchCount} vouches)`}
                  </span>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-sm font-bold text-[var(--text-primary)]">
                      AP
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                          Adrian Pratama
                        </p>
                        <CampusStamp code="UI" />
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {isId ? 'Ilmu Komputer · Angkatan 2024' : 'Computer Science · Class of 2024'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {SAMPLE_VOUCH_SUMMARY.verifiedSkills.slice(0, 4).map((item) => (
                      <span
                        key={item.skill}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
                      >
                        <Check className="h-3.5 w-3.5 text-[var(--sf-emerald-soft)]" aria-hidden="true" />
                        {item.skill}
                        <span className="tabular-nums text-[11px] text-[var(--text-muted)]">
                          +{item.count}
                        </span>
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span className="tabular-nums">
                      {isId
                        ? `Vouch rekan dari ${SAMPLE_VOUCH_SUMMARY.vouchCount} tim selesai`
                        : `Peer vouches from ${SAMPLE_VOUCH_SUMMARY.vouchCount} completed squads`}
                    </span>
                    <span className="font-semibold text-[var(--sf-emerald-soft)]">
                      {isId ? 'Tersedia' : 'Available'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeIndex === 2 && (
              <div key="apply" className="sf-tab-enter space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {isId ? 'Pratinjau Lamar Cepat' : 'Quick Apply preview'}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sf-emerald)]/30 bg-[var(--sf-emerald)]/10 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--sf-emerald-soft)]">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    {isId ? '88% cocok' : '88% match'}
                  </span>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 space-y-3">
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">
                      Frontend Engineer · Campus AI Study Buddy
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {isId
                        ? 'UI · Tim Hackathon · 3 skill cocok'
                        : 'UI · Hackathon Team · 3 matched skills'}
                    </p>
                  </div>

                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {isId
                      ? 'Membangun portal fakultas kami dengan Next.js + TypeScript semester lalu. Siap menangani UI dasbor dan merilis sebelum demo hari Minggu.'
                      : 'Built our faculty portal in Next.js + TypeScript last semester. Ready to own the dashboard UI and ship before Sunday’s demo.'}
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="text-xs text-[var(--text-muted)]">
                      {isId
                        ? 'WhatsApp terbuka setelah terpilih'
                        : 'WhatsApp unlocks once shortlisted'}
                    </span>
                    <a href="#opportunities-board" className="sf-btn-primary h-9 rounded-lg pl-3.5 pr-2.5 text-xs">
                      {isId ? 'Jelajahi papan peluang' : 'Explore the board'}
                      <ArrowRight className="h-4 w-4 translate-x-[0.5px]" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            )}
          </HairlineCard>
        </div>
      </div>
    </section>
  );
}
