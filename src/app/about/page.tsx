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
      <span className="inline-block h-8 w-10 animate-pulse rounded bg-white/10" aria-hidden="true" />
    ) : (
      value
    );

  return (
    <div className="flex-1 pb-16 bg-[var(--bg-canvas)] min-h-screen text-slate-100">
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
        stats={[
          { label: isId ? 'Kampus terverifikasi' : 'Verified campuses', value: PRESEEDED_UNIVERSITIES.length },
          { label: isId ? 'Peran terbuka' : 'Open roles', value: statValue(stats?.roles) },
          { label: isId ? 'Tim lintas kampus' : 'Cross-campus teams', value: statValue(stats?.cross) },
        ]}
        accentVariant={1}
      />

      <div className="container mx-auto max-w-5xl px-4 py-14 space-y-14">
        {/* Values */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {values.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-2xl border border-[var(--border-subtle)] bg-sf-surface p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--sf-action)]">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-3 text-base font-semibold text-[var(--text-primary)]">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{body}</p>
            </div>
          ))}
        </div>

        {/* Timeline */}
        <ScrollReveal>
          <div>
            <h2 className="text-xl font-medium text-[var(--text-primary)] sm:text-2xl">
              {isId ? 'Dari ruang kelas ke produk nyata' : 'From classroom to shipped product'}
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-[var(--text-muted)]">
              {isId
                ? 'Tiga tahap, alur yang sama setiap semester.'
                : 'Three stages, the same loop every semester.'}
            </p>
            <ol className="mt-8 grid gap-5 md:grid-cols-3">
              {stages.map(({ icon: Icon, title, body }, index) => (
                <li key={title} className="relative rounded-2xl border border-[var(--border-subtle)] bg-sf-surface p-6">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--sf-action)]/30 bg-[var(--sf-action)]/10 text-[var(--sf-action)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-[var(--text-primary)]">{title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{body}</p>
                  {index < stages.length - 1 && (
                    <span aria-hidden="true" className="absolute -right-3 top-1/2 hidden h-px w-6 bg-[var(--border-subtle)] md:block" />
                  )}
                </li>
              ))}
            </ol>
          </div>
        </ScrollReveal>

        {/* Closing CTA */}
        <ScrollReveal>
          <div className="rounded-3xl border border-sf-border bg-sf-surface p-8 sm:p-10">
            <Target className="h-6 w-6 text-[var(--sf-action)]" aria-hidden="true" />
            <h2 className="mt-3 text-2xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
              {isId ? 'Siap menemukan rekan tim kampusmu?' : 'Ready to find your campus co-founders?'}
            </h2>
            <p className="mt-2 max-w-xl text-sm text-[var(--text-secondary)]">
              {isId
                ? 'Jelajahi peran aktif atau buka direktori talenta dan mulai percakapan.'
                : 'Browse live roles or open the talent directory and start a conversation.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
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
