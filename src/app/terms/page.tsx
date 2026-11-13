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
  { id: 'terms-transactions', title: '5. Ketentuan bertransaksi' },
  { id: 'terms-refunds', title: '6. Refund & sengketa' },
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
    <div className="flex-1 pb-16 bg-[#0a0f1d] min-h-screen text-slate-100">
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

            <section id="terms-transactions" className="scroll-mt-24 rounded-2xl border border-white/[0.1] bg-sf-surface p-6 sm:p-7">
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <ShieldCheck className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                5. Ketentuan Bertransaksi (Online Transaction Guidelines)
              </h2>
              <div className="mt-3 space-y-2 text-sm leading-relaxed text-slate-300">
                <p>
                  Plus tersedia sebesar <strong className="text-white">Rp 32.000/bulan</strong> dan Pro sebesar{' '}
                  <strong className="text-white">Rp 79.000/bulan</strong>. Keduanya adalah keanggotaan software
                  digital (SaaS) selama 30 hari, bukan produk fisik dan bukan saldo dompet digital atau top-up kredit.
                </p>
                <p>
                  Siswa memilih paket, memeriksa ringkasan dalam Rupiah (IDR), menyetujui ketentuan transaksi,
                  lalu membayar melalui Midtrans menggunakan QRIS, e-wallet, Virtual Account, atau kartu
                  3D-Secure. Membership aktif otomatis setelah pembayaran terverifikasi.
                </p>
                <p>
                  Harga sudah termasuk PPN. SkillForge tidak menambahkan biaya gateway, biaya admin, atau
                  surcharge apa pun di atas harga yang tertera. Bukti transaksi digital tersedia di dashboard
                  dan email, serta disimpan minimal 24 bulan.
                </p>
              </div>
            </section>

            <section id="terms-refunds" className="scroll-mt-24 rounded-2xl border border-white/[0.1] bg-sf-surface p-6 sm:p-7">
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <AlertTriangle className="h-5 w-5 text-amber-400" aria-hidden="true" />
                6. Kebijakan Pembatalan, Pengembalian Dana (Refund) &amp; Sengketa
              </h2>
              <div className="mt-3 space-y-2 text-sm leading-relaxed text-slate-300">
                <p>
                  Jika terjadi pembayaran ganda atau kegagalan teknis yang menyebabkan membership berbayar
                  tidak aktif dalam 1x24 jam, pengguna dapat mengajukan refund penuh secara manual dalam
                  7 hari kalender dengan mengirim email ke{' '}
                  <a href="mailto:support@skillforge.my.id" className="font-semibold text-sky-300 underline">
                    support@skillforge.my.id
                  </a>{' '}
                  beserta Order ID dan bukti pembayaran.
                </p>
                <p>
                  Refund yang disetujui diproses dalam 5–14 hari kerja sesuai kebijakan bank atau penyedia
                  e-wallet penerbit. Pengguna dapat membatalkan membership kapan saja dari Settings.
                  Membership tidak diperpanjang otomatis.
                </p>
                <p>
                  Sengketa atau chargeback akan ditinjau bersama Midtrans dan bukti transaksi yang tersimpan.
                </p>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
