'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ScrollReveal } from '@/components/ScrollReveal';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { dataService } from '@/lib/supabaseClient';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { computeOpenBoardCounts } from '@/lib/boardCounts';
import { useLanguage } from '@/context/LanguageContext';
import {
  SlidersHorizontal,
  ShieldCheck,
  Target,
  ArrowRight,
  Building2,
  MailCheck,
  Handshake,
  Rocket,
} from 'lucide-react';

export default function AboutPage() {
  const { isId } = useLanguage();
  // Null until the live board arrives: never show a seed or partial total.
  const [stats, setStats] = useState<{ roles: number; cross: number } | null>(null);

  const stages = isId
    ? [
        {
          icon: MailCheck,
          title: 'Verifikasi',
          body: 'Daftar menggunakan alamat .ac.id atau .edu resmi. Penyedia email sementara diblokir agar setiap profil terhubung ke kampus asli.',
        },
        {
          icon: Handshake,
          title: 'Cocokkan',
          body: 'Tambahkan jurusan, angkatan, dan skill kamu. Jelajahi peran dengan skor kecocokan yang jujur, lalu ajukan pitch ke tim yang sesuai.',
        },
        {
          icon: Rocket,
          title: 'Bangun',
          body: 'Begitu pemimpin proyek memilih atau menerimamu, kontak terbuka dan kalian berkoordinasi langsung via WhatsApp atau obrolan dalam aplikasi.',
        },
      ]
    : [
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

  const values = isId
    ? [
        {
          icon: Building2,
          title: 'Jaringan Kampus Terverifikasi',
          body: 'Profil mahasiswa terverifikasi domain di UI, ITB, BINUS, UGM, UNAIR, UB, dan kampus mitra mencegah spam dan menjaga kepercayaan mahasiswa.',
        },
        {
          icon: SlidersHorizontal,
          title: 'Pencocokan Cerdas',
          body: 'Skor kecocokan skill menilai keahlian teknis dan non-teknis terhadap kebutuhan posisi, menunjukkan kandidat di mana mereka paling cocok.',
        },
        {
          icon: ShieldCheck,
          title: 'Pesan Aman & Privat',
          body: 'Saluran kontak dan utas proyek hanya terbuka setelah kandidat dipilih atau diterima, mencegah pesan tak diundang.',
        },
      ]
    : [
        {
          icon: Building2,
          title: 'Verified Campus Network',
          body: 'Domain-verified student profiles across UI, ITB, BINUS, UGM, UNAIR, UB, and partner colleges prevent spam and protect student trust.',
        },
        {
          icon: SlidersHorizontal,
          title: 'Smart Matchmaking',
          body: 'Skill compatibility scores technical and soft skills against position requirements, showing candidates where they fit best.',
        },
        {
          icon: ShieldCheck,
          title: 'Privacy-Safe Messaging',
          body: 'Contact channels and project threads unlock only once a candidate is shortlisted or accepted, eliminating unsolicited outreach.',
        },
      ];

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
      <span className="text-[var(--text-muted)]" aria-label={isId ? 'Memuat' : 'Loading'}>
        —
      </span>
    ) : (
      value
    );

  const featuredCampuses = PRESEEDED_UNIVERSITIES.slice(0, 8);
  const remainingCampusCount = Math.max(0, PRESEEDED_UNIVERSITIES.length - featuredCampuses.length);

  return (
    <div className="flex-1 min-h-screen bg-[var(--bg-canvas)] pb-16 text-[var(--text-primary)]">
      <PageHeroHeader
        badge={isId ? 'Tentang SkillForge' : 'About SkillForge'}
        badgeIcon={Building2}
        title={
          isId
            ? 'Menghubungkan talenta kampus dan proyek mahasiswa nyata'
            : 'Bridging campus talent and real student projects'
        }
        subtitle={
          isId
            ? 'SkillForge adalah platform rekrutmen dan pencocokan skill khusus kampus di Indonesia untuk mahasiswa pembangun, pengurus UKM, dan tim lomba.'
            : "SkillForge is Indonesia's campus-first recruitment and skill-matching platform for undergraduate builders, UKM organizers, and hackathon teams."
        }
        accent={
          <div className="overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)]">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] px-6 py-3.5">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--sf-action)]" aria-hidden="true" />
                {isId ? 'Jaringan kampus aktif' : 'Live campus network'}
              </span>
              <span className="font-mono text-xs text-[var(--sf-action)]">
                .ac.id · .edu
              </span>
            </div>

            <div className="px-6 py-5">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <p className="text-xs text-[var(--text-muted)]">
                    {isId ? 'Universitas terverifikasi' : 'Verified universities'}
                  </p>
                  <p className="mt-1.5 font-[family-name:var(--font-display)] text-4xl font-medium tracking-[-0.02em] tabular-nums text-[var(--text-primary)]">
                    {PRESEEDED_UNIVERSITIES.length}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-6 text-right">
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">
                      {isId ? 'Peran terbuka' : 'Open roles'}
                    </p>
                    <p className="mt-1.5 text-2xl font-medium tabular-nums text-[var(--text-primary)]">
                      {statValue(stats?.roles)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">
                      {isId ? 'Lintas kampus' : 'Cross-campus'}
                    </p>
                    <p className="mt-1.5 text-2xl font-medium tabular-nums text-[var(--text-primary)]">
                      {statValue(stats?.cross)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-4">
              <div className="flex flex-wrap items-center gap-2">
                {featuredCampuses.map((campus) => (
                  <span
                    key={campus.id}
                    className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono text-xs text-[var(--text-secondary)]"
                  >
                    {campus.short_name}
                  </span>
                ))}
                {remainingCampusCount > 0 && (
                  <span className="px-1.5 font-mono text-xs text-[var(--text-muted)]">
                    +{remainingCampusCount}
                  </span>
                )}
              </div>
            </div>
          </div>
        }
        accentVariant={1}
      />

      <div className="container mx-auto max-w-7xl space-y-16 px-4 py-12 sm:px-6 sm:py-16">
        {/* Asymmetric editorial principles */}
        <section className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-12">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <p className="text-xs font-medium text-[var(--sf-action)]">
              {isId ? 'Prinsip jaringan' : 'Network principles'}
            </p>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
              {isId
                ? 'Dibangun untuk kepercayaan mahasiswa, bukan spam'
                : 'Built for student trust, not cold outreach'}
            </h2>
            <p className="mt-3 max-w-md text-sm leading-6 text-[var(--text-secondary)]">
              {isId
                ? 'Setiap profil terhubung ke domain akademik asli, setiap kecocokan dijelaskan secara transparan, dan kontak pribadi tetap tertutup sampai kedua pihak cocok.'
                : 'Every profile maps to a real academic domain, every match is explained transparently, and personal contact stays sealed until both sides align.'}
            </p>
          </div>

          <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            {values.map(({ icon: Icon, title, body }, idx) => (
              <div key={title} className="flex items-start gap-4 p-6">
                <span className="mt-0.5 font-mono text-xs text-[var(--text-muted)] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 shrink-0 text-[var(--sf-action)]" aria-hidden="true" />
                    <h3 className="text-base font-medium text-[var(--text-primary)]">{title}</h3>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Semester workflow band */}
        <ScrollReveal>
          <section>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-medium text-[var(--sf-action)]">
                  {isId ? 'Alur semester' : 'Semester loop'}
                </p>
                <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
                  {isId ? 'Dari ruang kelas ke produk nyata' : 'From classroom to shipped product'}
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-6 text-[var(--text-secondary)]">
                {isId
                  ? 'Tiga tahap, alur yang sama setiap semester.'
                  : 'Three stages, the same loop every semester.'}
              </p>
            </div>

            <ol className="mt-8 grid divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] md:grid-cols-3 md:divide-x md:divide-y-0">
              {stages.map(({ icon: Icon, title, body }, index) => (
                <li key={title} className="flex flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-medium text-[var(--sf-action)] tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <Icon className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                    </div>
                    <h3 className="mt-6 font-[family-name:var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                      {title}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </ScrollReveal>

        {/* Closing CTA */}
        <ScrollReveal>
          <div className="flex flex-col justify-between gap-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 font-mono text-xs text-[var(--sf-action)]">
                <Target className="h-4 w-4" aria-hidden="true" />
                <span>{isId ? 'Mulai berkolaborasi' : 'Start collaborating'}</span>
              </div>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
                {isId ? 'Siap menemukan rekan tim kampusmu?' : 'Ready to find your campus co-founders?'}
              </h2>
              <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
                {isId
                  ? 'Jelajahi peran aktif atau buka direktori talenta dan mulai percakapan.'
                  : 'Browse live roles or open the talent directory and start a conversation.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
              <Link href="/" className="sf-btn-primary text-sm">
                {isId ? 'Jelajahi papan peluang' : 'Explore the board'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/talent" className="sf-btn-secondary text-sm">
                {isId ? 'Telusuri direktori mahasiswa' : 'Browse student directory'}
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </div>
  );
}
