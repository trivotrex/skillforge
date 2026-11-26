'use client';

import React from 'react';
import Link from 'next/link';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { StickyToc, type TocSection } from '@/components/ui/StickyToc';
import {
  FileText,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Users,
  Lock,
  Scale,
} from 'lucide-react';

const SECTIONS: TocSection[] = [
  { id: 'terms-conduct', title: '1. Code of conduct' },
  { id: 'terms-posting', title: '2. Posting guidelines' },
  { id: 'terms-accounts', title: '3. Real student identity' },
  { id: 'terms-e2ee', title: '4. End-to-End Encrypted chats' },
  { id: 'terms-ite', title: '5. UU ITE & UU PDP compliance' },
  { id: 'terms-transactions', title: '6. Electronic transactions (UUPK)' },
  { id: 'refund', title: '7. Refund, disputes & governing law' },
  { id: 'terms-id-summary', title: 'Ringkasan Hukum (ID)' },
];

const TLDR = [
  {
    icon: Lock,
    title: 'End-to-End Encrypted chats',
    body: 'Direct project chats are encrypted client-side with AES-256-GCM so only you and your collaborator can read them.',
  },
  {
    icon: Scale,
    title: 'UU ITE & UU PDP compliant',
    body: 'Governed by Indonesian law (UU No. 1/2024 ITE, UU No. 27/2022 PDP, PP No. 71/2019 PSTE, and UU No. 8/1999 UUPK).',
  },
  {
    icon: ShieldCheck,
    title: 'Real student identity',
    body: 'Verified academic emails keep the network authentic. Harassment, fraud, hate speech, and spam are strictly prohibited.',
  },
];

export default function TermsPage() {
  return (
    <div className="flex-1 pb-16 bg-[var(--bg-canvas)] min-h-screen text-[var(--text-primary)]">
      <PageHeroHeader
        badge="Terms of Service · UU ITE & UU PDP Compliant · November 2026"
        badgeIcon={FileText}
        title="Terms of Service & Legal Compliance"
        subtitle="Clear rules for collegiate collaboration, end-to-end encrypted communications, and compliance with Indonesian Electronic Information, Consumer Protection, and Personal Data Protection laws."
        accentVariant={3}
      />

      <div className="container mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-4 sm:grid-cols-3">
          {TLDR.map(({ icon: Icon, title, body }) => (
            <div
              key={title}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--sf-action)]/30 bg-[var(--sf-action)]/10 text-[var(--sf-action)]">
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
              id="terms-conduct"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-7"
            >
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                <Users className="h-5 w-5 text-[var(--sf-emerald-soft)]" aria-hidden="true" />
                1. Collegiate code of conduct
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                SkillForge is a collegiate collaboration platform for academic, extracurricular, hackathon,
                research, and student startup recruitment. Discrimination, harassment, defamation,
                doxxing, impersonation, or dishonesty about coursework and technical credentials result
                in immediate account suspension or permanent termination.
              </p>
            </section>

            <section
              id="terms-posting"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-7"
            >
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                <CheckCircle2 className="h-5 w-5 text-[var(--sf-action)]" aria-hidden="true" />
                2. Project posting guidelines &amp; intellectual property
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                Projects must represent genuine campus initiatives, hackathon teams, student organizations
                (UKM/BEM), research groups, or student-led software ventures. Commercial spam, multi-level
                marketing (MLM), illegal schemes, academic cheating / joki tugas, and fraudulent listings
                are strictly prohibited. Intellectual property created within a team remains owned by its
                respective student creators under their team agreement.
              </p>
            </section>

            <section
              id="terms-accounts"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-7"
            >
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                <AlertTriangle className="h-5 w-5 text-[var(--sf-gold)]" aria-hidden="true" />
                3. Real student identity &amp; account security
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                Members register with an authentic student or academic email address (such as{' '}
                <code className="rounded bg-[var(--bg-inset)] px-1.5 py-0.5 text-xs">.ac.id</code> or{' '}
                <code className="rounded bg-[var(--bg-inset)] px-1.5 py-0.5 text-xs">.edu</code>).
                Disposable or temporary email domains used to bypass identity verification are blocked
                automatically. You are responsible for safeguarding your login credentials and session.
              </p>
            </section>

            <section
              id="terms-e2ee"
              className="scroll-mt-24 rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.04] p-6 sm:p-7"
            >
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                <Lock className="h-5 w-5 text-[var(--sf-emerald-soft)]" aria-hidden="true" />
                4. End-to-End Encrypted (E2EE) communications
              </h2>
              <div className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                <p>
                  In-app direct messages between project leads and shortlisted or accepted applicants are
                  protected with client-side <strong className="text-[var(--text-primary)]">AES-256-GCM End-to-End Encryption</strong>{' '}
                  derived via HKDF-SHA-256 in the browser before transmission. Database storage and
                  network relays only process authenticated ciphertext.
                </p>
                <p>
                  Participants can verify their encrypted session using the in-drawer{' '}
                  <strong className="text-[var(--text-primary)]">Thread Safety Number</strong>. Because
                  messages are end-to-end encrypted, SkillForge cannot decrypt private threads; however,
                  if a user reports abusive or unlawful content and voluntarily provides evidence, we will
                  investigate and take account-level enforcement action in accordance with Indonesian law.
                </p>
              </div>
            </section>

            <section
              id="terms-ite"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-7"
            >
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                <Scale className="h-5 w-5 text-[var(--sf-action)]" aria-hidden="true" />
                5. Indonesian regulatory compliance (UU ITE, PP PSTE &amp; UU PDP)
              </h2>
              <div className="mt-3 space-y-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                <p>
                  SkillForge operates as an Electronic System Operator (Penyelenggara Sistem Elektronik /
                  PSE) adhering to Indonesian statutory regulations:
                </p>
                <ul className="list-disc space-y-1.5 pl-5 text-xs sm:text-sm">
                  <li>
                    <strong className="text-[var(--text-primary)]">
                      UU No. 11 Tahun 2008 jo. UU No. 19 Tahun 2016 jo. UU No. 1 Tahun 2024 (UU ITE):
                    </strong>{' '}
                    Users are strictly prohibited from transmitting, posting, or distributing content that
                    violates decency, gambling, defamation (Pasal 27A), extortion, consumer fraud, hate
                    speech / SARA (Pasal 28), or unauthorized system access (Pasal 30).
                  </li>
                  <li>
                    <strong className="text-[var(--text-primary)]">
                      PP No. 71 Tahun 2019 (PP PSTE):
                    </strong>{' '}
                    Electronic contracts, digital consent checkboxes, and timestamped transaction logs are
                    valid electronic evidence. Verified takedown notices for unlawful content are processed
                    within 1×24 hours.
                  </li>
                  <li>
                    <strong className="text-[var(--text-primary)]">
                      UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP):
                    </strong>{' '}
                    Personal data is processed strictly on explicit consent and contractual necessity. See
                    our{' '}
                    <Link href="/privacy" className="font-semibold text-[var(--sf-action)] underline">
                      Privacy Policy
                    </Link>{' '}
                    for your full statutory data subject rights.
                  </li>
                </ul>
                <p className="text-xs text-[var(--text-muted)]">
                  To report prohibited content, harassment, or legal takedown requests, email{' '}
                  <a
                    href="mailto:na.bonafena@gmail.com"
                    className="font-semibold text-[var(--sf-action)] underline"
                  >
                    na.bonafena@gmail.com
                  </a>{' '}
                  with subject &ldquo;[Legal / Abuse Report]&rdquo;.
                </p>
              </div>
            </section>

            <section
              id="terms-transactions"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-7"
            >
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                <ShieldCheck className="h-5 w-5 text-[var(--sf-emerald-soft)]" aria-hidden="true" />
                6. Online transaction terms (UU No. 8 Tahun 1999 — UUPK)
              </h2>
              <div className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                <p>
                  Plus is available at <strong className="tabular-nums text-[var(--text-primary)]">Rp 15.000/mo</strong>, Pro at{' '}
                  <strong className="tabular-nums text-[var(--text-primary)]">Rp 25.000/mo</strong>, and 7-day Project Boost at{' '}
                  <strong className="tabular-nums text-[var(--text-primary)]">Rp 20.000</strong>. All are digital software (SaaS) features — not physical goods, digital wallet balances, or credit top-ups.
                </p>
                <p>
                  In compliance with Indonesian Consumer Protection Law (UUPK), all listed prices are
                  transparent in Indonesian Rupiah (IDR) and include VAT (PPN). SkillForge adds zero
                  hidden gateway fees, admin charges, or checkout surcharges. Digital receipts remain
                  accessible in Settings and are archived for at least 24 months.
                </p>
              </div>
            </section>

            <section
              id="refund"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-7"
            >
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                <AlertTriangle className="h-5 w-5 text-[var(--sf-gold)]" aria-hidden="true" />
                7. Cancellation, refund, disputes &amp; governing law
              </h2>
              <div className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                <p>
                  If a duplicate charge occurs or a technical issue prevents your paid membership or
                  Project Boost from activating within 24 hours, you may request a full manual refund
                  within 7 calendar days by emailing{' '}
                  <a href="mailto:na.bonafena@gmail.com" className="font-semibold text-[var(--sf-action)] underline">
                    na.bonafena@gmail.com
                  </a>{' '}
                  with your Order ID and payment proof.
                </p>
                <p>
                  Approved refunds are processed within 5–14 business days according to your issuing bank
                  or e-wallet provider. You can cancel your membership anytime from Settings; memberships
                  do not auto-renew.
                </p>
                <p>
                  These Terms are governed by and construed in accordance with the laws of the{' '}
                  <strong className="text-[var(--text-primary)]">Republic of Indonesia</strong>. Any
                  dispute shall first be resolved amicably (musyawarah untuk mufakat) within 30 days, and
                  if unresolved, settled under Indonesian jurisdiction.
                </p>
              </div>
            </section>

            <section
              id="terms-id-summary"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-6 sm:p-7"
            >
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Ringkasan Kepatuhan Hukum Indonesia (UU ITE, UU PDP &amp; UUPK)
              </h2>
              <div className="mt-3 space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                <p>
                  1. <strong className="text-[var(--text-primary)]">Enkripsi End-to-End (E2EE):</strong>{' '}
                  Seluruh percakapan langsung antar anggota proyek dienkripsi secara lokal di perangkat
                  menggunakan AES-256-GCM sehingga isi pesan tidak dapat dibaca oleh pihak ketiga.
                </p>
                <p>
                  2. <strong className="text-[var(--text-primary)]">UU ITE &amp; PP PSTE:</strong>{' '}
                  Pengguna dilarang menyebarkan konten melanggar hukum (penipuan, pencemaran nama baik,
                  SARA, peretasan, atau joki tugas). Laporan pelanggaran diproses maksimal 1×24 jam.
                </p>
                <p>
                  3. <strong className="text-[var(--text-primary)]">Transaksi &amp; Refund (UUPK):</strong>{' '}
                  Plus (<strong className="tabular-nums text-[var(--text-primary)]">Rp 15.000/bln</strong>), Pro (
                  <strong className="tabular-nums text-[var(--text-primary)]">Rp 25.000/bln</strong>), dan Boost Proyek (
                  <strong className="tabular-nums text-[var(--text-primary)]">Rp 20.000/7 hari</strong>) dibayar via QRIS,
                  sudah termasuk PPN tanpa biaya tambahan, tidak diperpanjang otomatis, dan bukti transaksi
                  disimpan minimal 24 bulan. Pengajuan refund akibat pembayaran ganda atau kendala aktivasi
                  dalam 1×24 jam dapat dikirim ke{' '}
                  <a href="mailto:na.bonafena@gmail.com" className="font-semibold text-[var(--sf-action)] underline">
                    na.bonafena@gmail.com
                  </a>{' '}
                  dalam 7 hari kalender (proses 5–14 hari kerja).
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
