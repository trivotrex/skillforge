'use client';

import React from 'react';
import Link from 'next/link';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { StickyToc, type TocSection } from '@/components/ui/StickyToc';
import { ShieldCheck, Lock, Mail, EyeOff, UserCheck, Scale, Bell } from 'lucide-react';

const SECTIONS: TocSection[] = [
  { id: 'privacy-controller', title: '1. Data controller & legal basis' },
  { id: 'privacy-verification', title: '2. Campus email verification' },
  { id: 'privacy-contact', title: '3. Contact reveal rules' },
  { id: 'privacy-e2ee', title: '4. E2EE chats & storage security' },
  { id: 'privacy-rights', title: '5. Your rights (UU PDP)' },
  { id: 'privacy-breach', title: '6. Retention & breach notice' },
  { id: 'privacy-id-summary', title: 'Ringkasan UU PDP (ID)' },
];

const TLDR = [
  {
    icon: Lock,
    title: 'End-to-End Encrypted chats',
    body: 'Direct project chats are encrypted in your browser with AES-256-GCM before transmission. Only thread participants hold the derived key.',
  },
  {
    icon: EyeOff,
    title: 'Your number stays sealed',
    body: 'WhatsApp, Telegram, and phone details are never public and only unlock when a project lead shortlists or accepts you.',
  },
  {
    icon: Scale,
    title: 'UU No. 27 Tahun 2022 (UU PDP)',
    body: 'Full statutory rights to access, correct, export, withdraw consent, or permanently erase your personal data.',
  },
];

export default function PrivacyPage() {
  return (
    <div className="flex-1 pb-16 bg-[var(--bg-canvas)] min-h-screen text-[var(--text-primary)]">
      <PageHeroHeader
        badge="Privacy Policy · UU No. 27 Tahun 2022 (UU PDP) · November 2026"
        badgeIcon={ShieldCheck}
        title="Student data privacy & E2EE security"
        subtitle="Transparent personal data protection aligned with Indonesia's Personal Data Protection Law (UU PDP) and client-side End-to-End Encryption."
        accentVariant={5}
      />

      <div className="container mx-auto max-w-6xl px-4 py-14">
        {/* TL;DR strip */}
        <div className="grid gap-4 sm:grid-cols-3">
          {TLDR.map(({ icon: Icon, title, body }) => (
            <div
              key={title}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-[var(--sf-emerald-soft)]">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-sm font-bold text-[var(--text-primary)]">{title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">{body}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,230px)_minmax(0,1fr)]">
          <StickyToc sections={SECTIONS} />

          <div className="space-y-4">
            <section
              id="privacy-controller"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-7"
            >
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                <Scale className="h-5 w-5 text-[var(--sf-action)]" aria-hidden="true" />
                1. Data controller &amp; legal basis (Pasal 20 UU PDP)
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                SkillForge acts as the Personal Data Controller (Pengendali Data Pribadi). We process
                student personal data solely on explicit user consent (persetujuan yang sah secara
                eksplisit) and contractual necessity to provide campus project matching, notifications,
                and QRIS membership fulfillment. For any privacy or Data Protection Officer (DPO)
                inquiry, contact{' '}
                <a
                  href="mailto:na.bonafena@gmail.com"
                  className="font-semibold text-[var(--sf-action)] underline"
                >
                  na.bonafena@gmail.com
                </a>
                .
              </p>
            </section>

            <section
              id="privacy-verification"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-7"
            >
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                <Mail className="h-5 w-5 text-[var(--sf-action)]" aria-hidden="true" />
                2. Campus email domain verification &amp; data minimization
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                SkillForge verifies identity using recognised university domains (.ac.id, .edu). We
                collect only the minimum data needed: name, academic email, university/major, skill tags,
                optional portfolio links, and optional contact handles. We never sell personal data to
                third-party advertisers or data brokers.
              </p>
            </section>

            <section
              id="privacy-contact"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-7"
            >
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                <EyeOff className="h-5 w-5 text-[var(--sf-gold)]" aria-hidden="true" />
                3. Anti-leak contact reveal
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                Your WhatsApp number, Telegram handle, and phone contact are sealed from public view.
                Direct contact channels and encrypted project threads unlock only when:
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs sm:text-sm text-[var(--text-secondary)]">
                <li>
                  A project creator marks your application as{' '}
                  <strong className="text-[var(--text-primary)]">Shortlisted</strong> or{' '}
                  <strong className="text-[var(--text-primary)]">Accepted</strong>.
                </li>
                <li>You accept a project lead&apos;s direct collaboration invitation.</li>
              </ul>
            </section>

            <section
              id="privacy-e2ee"
              className="scroll-mt-24 rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.04] p-6 sm:p-7"
            >
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                <Lock className="h-5 w-5 text-[var(--sf-emerald-soft)]" aria-hidden="true" />
                4. End-to-End Encrypted (E2EE) chats &amp; Row Level Security
              </h2>
              <div className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                <p>
                  Direct application messages are encrypted end-to-end in the client browser using{' '}
                  <strong className="text-[var(--text-primary)]">AES-256-GCM</strong> with HKDF-SHA-256
                  thread keys and random 96-bit nonces per message. Only ciphertext is transmitted over
                  TLS and stored in our database.
                </p>
                <p>
                  All database tables enforce Supabase Row Level Security (RLS) so applications, private
                  pitches, payment receipts, and encrypted messages are strictly isolated to authorized
                  participants.
                </p>
              </div>
            </section>

            <section
              id="privacy-rights"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-7"
            >
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                <UserCheck className="h-5 w-5 text-[var(--sf-emerald-soft)]" aria-hidden="true" />
                5. Your statutory rights (Pasal 5–13 UU PDP)
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                Under UU No. 27 Tahun 2022, you have the right to:
              </p>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-xs sm:text-sm text-[var(--text-secondary)]">
                <li>Obtain clear information about the purpose and legal basis of data processing.</li>
                <li>Access, update, and rectify inaccurate profile information at any time.</li>
                <li>Withdraw consent, restrict processing, or request permanent account &amp; data erasure.</li>
                <li>Receive a portable copy of your personal data upon request.</li>
              </ul>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                Manage your profile, notification preferences, or delete your account directly in the{' '}
                <Link
                  href="/settings"
                  className="font-semibold text-[var(--sf-action)] underline underline-offset-2"
                >
                  Settings Center
                </Link>
                .
              </p>
            </section>

            <section
              id="privacy-breach"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-7"
            >
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                <Bell className="h-5 w-5 text-[var(--sf-gold)]" aria-hidden="true" />
                6. Data retention &amp; 3×24 hour breach notification
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                Account profile data is retained while your account is active and purged upon deletion
                request. Electronic payment receipts are archived for 24 months in accordance with
                Indonesian commercial and tax audit obligations. In the unlikely event of a personal data
                protection failure, SkillForge will notify affected users and the relevant Indonesian
                supervisory authority within <strong className="text-[var(--text-primary)]">3×24 hours</strong>{' '}
                as mandated by Pasal 46 UU PDP.
              </p>
            </section>

            <section
              id="privacy-id-summary"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-6 sm:p-7"
            >
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Ringkasan Kebijakan Privasi (UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi)
              </h2>
              <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                SkillForge memproses data pribadi mahasiswa berdasarkan persetujuan eksplisit untuk
                keperluan kolaborasi proyek kampus. Pesan langsung dilindungi enkripsi End-to-End
                (AES-256-GCM) di browser sebelum dikirim. Anda berhak mengakses, memperbaiki, menarik
                persetujuan, atau menghapus akun dan data pribadi Anda kapan saja melalui halaman{' '}
                <Link href="/settings" className="font-semibold text-[var(--sf-action)] underline">
                  Pengaturan
                </Link>{' '}
                atau menghubungi DPO di{' '}
                <a
                  href="mailto:na.bonafena@gmail.com"
                  className="font-semibold text-[var(--sf-action)] underline"
                >
                  na.bonafena@gmail.com
                </a>
                .
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
