'use client';

import React from 'react';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { StickyToc, type TocSection } from '@/components/ui/StickyToc';
import { FileText, CheckCircle2, AlertTriangle, ShieldCheck, Users } from 'lucide-react';

const SECTIONS: TocSection[] = [
  { id: 'terms-conduct', title: '1. Code of conduct' },
  { id: 'terms-posting', title: '2. Posting guidelines' },
  { id: 'terms-accounts', title: '3. Real student identity' },
  { id: 'terms-outcomes', title: '4. Outcomes disclaimer' },
  { id: 'terms-transactions', title: '5. Transaction terms' },
  { id: 'refund', title: '6. Refund & disputes' },
  { id: 'terms-id-summary', title: 'Ringkasan (ID)' },
];

const TLDR = [
  {
    icon: Users,
    title: 'Respectful by default',
    body: 'Harassment, discrimination, and dishonest pitches lead to suspension. This is a collegiate network.',
  },
  {
    icon: CheckCircle2,
    title: 'Genuine projects only',
    body: 'Hackathons, UKM committees, campus events, and student startups. No spam, MLMs, or fake assignments.',
  },
  {
    icon: ShieldCheck,
    title: 'Real student identity',
    body: 'One authentic academic email per person. Throwaway domains used to bypass verification are removed.',
  },
];

export default function TermsPage() {
  return (
    <div className="flex-1 pb-16 bg-[var(--bg-canvas)] min-h-screen text-slate-100">
      <PageHeroHeader
        badge="Terms of Service · Last updated November 2026"
        badgeIcon={FileText}
        title="Terms & community standards."
        subtitle="The short version: be a real student, post real projects, and treat collaborators with respect."
        accentVariant={3}
      />

      <main className="container mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-4 sm:grid-cols-3">
          {TLDR.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-2xl border border-white/[0.1] bg-sf-surface p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-300">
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
            <section id="terms-conduct" className="scroll-mt-24 rounded-2xl border border-white/[0.1] bg-sf-surface p-6 sm:p-7">
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <CheckCircle2 className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                1. Collegiate code of conduct
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                SkillForge is for academic, extracurricular, and collegiate project recruitment. Discrimination,
                offensive pitches, harassment, or dishonesty about coursework and technical background lead to
                immediate profile suspension.
              </p>
            </section>

            <section id="terms-posting" className="scroll-mt-24 rounded-2xl border border-white/[0.1] bg-sf-surface p-6 sm:p-7">
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <FileText className="h-5 w-5 text-sky-400" aria-hidden="true" />
                2. Project posting guidelines
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Projects must represent genuine campus initiatives, hackathon teams, club activities, or student-led
                software development. Commercial spam, multi-level marketing, and fraudulent assignments are
                prohibited.
              </p>
            </section>

            <section id="terms-accounts" className="scroll-mt-24 rounded-2xl border border-white/[0.1] bg-sf-surface p-6 sm:p-7">
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <AlertTriangle className="h-5 w-5 text-amber-400" aria-hidden="true" />
                3. Real student identity
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Members may only register with an authentic student or academic email address. Using temporary
                throwaway domains to bypass identity checks or spam project boards violates these terms and results in
                automated cleanup.
              </p>
            </section>

            <section id="terms-outcomes" className="scroll-mt-24 rounded-2xl border border-white/[0.1] bg-sf-surface p-6 sm:p-7">
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <ShieldCheck className="h-5 w-5 text-indigo-400" aria-hidden="true" />
                4. Academic & competition outcomes
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                SkillForge provides the matching software and communication infrastructure. Decisions to accept or
                reject candidates remain at the sole discretion of student project leaders and committees.
              </p>
            </section>

            <section id="terms-transactions" className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-7">
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                <ShieldCheck className="h-5 w-5 text-[var(--sf-emerald-soft)]" aria-hidden="true" />
                5. Online transaction terms
              </h2>
              <div className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                <p>
                  Plus is available at <strong className="tabular-nums text-[var(--text-primary)]">Rp 15.000/mo</strong> and Pro at{' '}
                  <strong className="tabular-nums text-[var(--text-primary)]">Rp 25.000/mo</strong>. Both are 30-day digital software (SaaS) memberships — not physical goods, digital wallet balances, or credit top-ups.
                </p>
                <p>
                  Students choose a plan, review the Indonesian Rupiah (IDR) summary, accept these transaction terms, and complete QRIS payment processed by BAYAR GG. Memberships activate automatically once verified.
                </p>
                <p>
                  Prices include VAT (PPN). SkillForge adds zero gateway fees, admin charges, or surcharges above the listed price. Digital receipts are available in Settings and email, archived for at least 24 months.
                </p>
              </div>
            </section>

            <section id="refund" className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-7">
              <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                <AlertTriangle className="h-5 w-5 text-[var(--sf-gold)]" aria-hidden="true" />
                6. Cancellation, refund &amp; dispute policy
              </h2>
              <div className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                <p>
                  If a duplicate charge occurs or a technical issue prevents your paid membership from activating within 24 hours, you may request a full manual refund within 7 calendar days by emailing{' '}
                  <a href="mailto:support@skillforge.my.id" className="font-semibold text-[var(--sf-action)] underline">
                    support@skillforge.my.id
                  </a>{' '}
                  with your Order ID and payment proof.
                </p>
                <p>
                  Approved refunds are processed within 5–14 business days according to your issuing bank or e-wallet provider. You can cancel your membership anytime from Settings; memberships do not auto-renew.
                </p>
                <p>
                  Disputes or chargebacks are reviewed together with BAYAR GG using archived transaction receipts.
                </p>
              </div>
            </section>

            <section id="terms-id-summary" className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-6 sm:p-7">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Indonesian Compliance Summary (Ringkasan Ketentuan Transaksi &amp; Refund)
              </h2>
              <div className="mt-3 space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                <p>
                  Paket Plus (<strong className="tabular-nums text-[var(--text-primary)]">Rp 15.000/bulan</strong>) dan Pro (<strong className="tabular-nums text-[var(--text-primary)]">Rp 25.000/bulan</strong>) adalah keanggotaan software digital 30 hari yang dibayar via QRIS BAYAR GG, sudah termasuk PPN tanpa biaya tambahan, tidak diperpanjang otomatis, dan bukti transaksi disimpan minimal 24 bulan.
                </p>
                <p>
                  Untuk pengajuan refund akibat pembayaran ganda atau kendala aktivasi dalam 1x24 jam, hubungi{' '}
                  <a href="mailto:support@skillforge.my.id" className="font-semibold text-[var(--sf-action)] underline">
                    support@skillforge.my.id
                  </a>{' '}
                  dalam 7 hari kalender dengan Order ID dan bukti bayar (proses 5–14 hari kerja).
                </p>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
