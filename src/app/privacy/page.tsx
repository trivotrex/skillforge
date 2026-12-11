'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { StickyToc, type TocSection } from '@/components/ui/StickyToc';
import { useLanguage } from '@/context/LanguageContext';
import { ShieldCheck, Lock, Mail, EyeOff, UserCheck, Scale, Bell } from 'lucide-react';

export default function PrivacyPage() {
  const { isId } = useLanguage();

  const sections: TocSection[] = useMemo(
    () =>
      isId
        ? [
            { id: 'privacy-controller', title: '1. Pengendali data & dasar hukum' },
            { id: 'privacy-verification', title: '2. Verifikasi email kampus' },
            { id: 'privacy-contact', title: '3. Aturan pembukaan kontak' },
            { id: 'privacy-e2ee', title: '4. Chat E2EE & keamanan data' },
            { id: 'privacy-rights', title: '5. Hak Anda (UU PDP)' },
            { id: 'privacy-breach', title: '6. Retensi & notifikasi pelanggaran' },
            { id: 'privacy-id-summary', title: 'Ringkasan UU PDP (ID)' },
          ]
        : [
            { id: 'privacy-controller', title: '1. Data controller & legal basis' },
            { id: 'privacy-verification', title: '2. Campus email verification' },
            { id: 'privacy-contact', title: '3. Contact reveal rules' },
            { id: 'privacy-e2ee', title: '4. E2EE chats & storage security' },
            { id: 'privacy-rights', title: '5. Your rights (UU PDP)' },
            { id: 'privacy-breach', title: '6. Retention & breach notice' },
            { id: 'privacy-id-summary', title: 'Ringkasan UU PDP (ID)' },
          ],
    [isId]
  );

  const tldr = isId
    ? [
        {
          icon: Lock,
          title: 'Obrolan Terenkripsi End-to-End',
          body: 'Obrolan proyek langsung dienkripsi di browser dengan AES-256-GCM sebelum dikirim. Hanya peserta utas yang memegang kunci turunannya.',
        },
        {
          icon: EyeOff,
          title: 'Nomor Anda tetap terlindungi',
          body: 'Detail WhatsApp, Telegram, dan telepon tidak pernah tampil publik dan hanya terbuka saat pemimpin proyek menandai Anda Terpilih atau Diterima.',
        },
        {
          icon: Scale,
          title: 'UU No. 27 Tahun 2022 (UU PDP)',
          body: 'Hak penuh berdasarkan undang-undang untuk mengakses, memperbaiki, mengekspor, menarik persetujuan, atau menghapus permanen data pribadi Anda.',
        },
      ]
    : [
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

  return (
    <div className="flex-1 pb-16 bg-[var(--bg-canvas)] min-h-screen text-[var(--text-primary)]">
      <PageHeroHeader
        badge={
          isId
            ? 'Kebijakan Privasi · UU No. 27 Tahun 2022 · November 2026'
            : 'Privacy Policy · UU No. 27 Tahun 2022 · November 2026'
        }
        badgeIcon={ShieldCheck}
        title={isId ? 'Privasi data mahasiswa & keamanan E2EE' : 'Student data privacy & E2EE security'}
        subtitle={
          isId
            ? 'Perlindungan data pribadi transparan selaras dengan Undang-Undang Pelindungan Data Pribadi Indonesia (UU PDP) dan enkripsi End-to-End sisi klien.'
            : "Transparent personal data protection aligned with Indonesia's Personal Data Protection Law (UU PDP) and client-side End-to-End Encryption."
        }
        accentVariant={5}
        accent={
          <div className="overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] px-6 py-3.5">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                <Lock className="h-3.5 w-3.5 text-[var(--sf-emerald-soft)]" aria-hidden="true" />
                {isId ? 'Spesifikasi keamanan' : 'Security specification'}
              </span>
              <span className="rounded-md border border-[var(--sf-emerald)]/35 bg-[var(--sf-emerald)]/10 px-2 py-0.5 font-mono text-xs text-[var(--sf-emerald-soft)]">
                UU PDP
              </span>
            </div>

            <div className="px-6 py-5">
              <p className="text-xs text-[var(--text-muted)]">
                {isId ? 'Enkripsi obrolan sisi klien' : 'Client-side chat cipher'}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
                AES-256-GCM
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-xs text-[var(--text-secondary)]">
                  HKDF-SHA-256
                </span>
                <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-xs text-[var(--text-secondary)]">
                  96-bit nonce
                </span>
                <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-xs text-[var(--text-secondary)]">
                  RLS
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 divide-x divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs">
              <div className="px-6 py-3.5">
                <p className="text-[var(--text-muted)]">{isId ? 'Kontak pribadi' : 'Personal contact'}</p>
                <p className="mt-1 font-medium text-[var(--text-primary)]">
                  {isId ? 'Tersegel publik' : 'Sealed publicly'}
                </p>
              </div>
              <div className="px-6 py-3.5">
                <p className="text-[var(--text-muted)]">{isId ? 'Notifikasi insiden' : 'Breach notice'}</p>
                <p className="mt-1 font-mono font-medium tabular-nums text-[var(--text-primary)]">
                  {isId ? '≤ 3×24 jam' : '≤ 3×24 hours'}
                </p>
              </div>
            </div>
          </div>
        }
      />

      <div className="container mx-auto max-w-7xl px-4 py-12 sm:px-6">
        {/* TL;DR strip */}
        <div className="grid divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {tldr.map(({ icon: Icon, title, body }, idx) => (
            <div key={title} className="p-6">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-[var(--sf-action)] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <Icon className="h-4 w-4 text-[var(--sf-emerald-soft)]" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-sm font-medium text-[var(--text-primary)]">{title}</h2>
              <p className="mt-2 text-xs leading-5 text-[var(--text-secondary)]">{body}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,240px)_minmax(0,1fr)] lg:gap-12">
          <StickyToc sections={sections} />

          <div className="space-y-6">
            <section
              id="privacy-controller"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
            >
              <h2 className="flex items-center gap-2.5 font-[family-name:var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                <Scale className="h-4 w-4 shrink-0 text-[var(--sf-action)]" aria-hidden="true" />
                {isId
                  ? '1. Pengendali data & dasar hukum (Pasal 20 UU PDP)'
                  : '1. Data controller & legal basis (Pasal 20 UU PDP)'}
              </h2>
              <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
                {isId ? (
                  <>
                    SkillForge bertindak sebagai Pengendali Data Pribadi. Kami memproses data pribadi mahasiswa
                    semata-mata berdasarkan persetujuan yang sah secara eksplisit dan kebutuhan kontraktual
                    untuk menyediakan pencocokan proyek kampus, notifikasi, serta pemenuhan keanggotaan QRIS.
                    Untuk pertanyaan privasi atau Data Protection Officer (DPO), hubungi{' '}
                    <a
                      href="mailto:na.bonafena@gmail.com"
                      className="font-semibold text-[var(--sf-action)] underline"
                    >
                      na.bonafena@gmail.com
                    </a>
                    .
                  </>
                ) : (
                  <>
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
                  </>
                )}
              </p>
            </section>

            <section
              id="privacy-verification"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
            >
              <h2 className="flex items-center gap-2.5 font-[family-name:var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                <Mail className="h-4 w-4 shrink-0 text-[var(--sf-action)]" aria-hidden="true" />
                {isId
                  ? '2. Verifikasi domain email kampus & minimisasi data'
                  : '2. Campus email domain verification & data minimization'}
              </h2>
              <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
                {isId
                  ? 'SkillForge memverifikasi identitas menggunakan domain universitas yang diakui (.ac.id, .edu). Kami hanya mengumpulkan data minimum yang dibutuhkan: nama, email akademik, universitas/jurusan, tag skill, tautan portofolio opsional, dan kontak opsional. Kami tidak pernah menjual data pribadi kepada pengiklan pihak ketiga atau pialang data.'
                  : 'SkillForge verifies identity using recognised university domains (.ac.id, .edu). We collect only the minimum data needed: name, academic email, university/major, skill tags, optional portfolio links, and optional contact handles. We never sell personal data to third-party advertisers or data brokers.'}
              </p>
            </section>

            <section
              id="privacy-contact"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
            >
              <h2 className="flex items-center gap-2.5 font-[family-name:var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                <EyeOff className="h-4 w-4 shrink-0 text-[var(--sf-gold)]" aria-hidden="true" />
                {isId ? '3. Pembukaan kontak anti-bocor' : '3. Anti-leak contact reveal'}
              </h2>
              <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
                {isId
                  ? 'Nomor WhatsApp, akun Telegram, dan kontak telepon Anda disegel dari tampilan publik. Saluran kontak langsung dan utas proyek terenkripsi hanya terbuka jika:'
                  : 'Your WhatsApp number, Telegram handle, and phone contact are sealed from public view. Direct contact channels and encrypted project threads unlock only when:'}
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs sm:text-sm text-[var(--text-secondary)]">
                <li>
                  {isId ? (
                    <>
                      Pembuat proyek menandai lamaran Anda sebagai{' '}
                      <strong className="text-[var(--text-primary)]">Terpilih (Shortlisted)</strong> atau{' '}
                      <strong className="text-[var(--text-primary)]">Diterima (Accepted)</strong>.
                    </>
                  ) : (
                    <>
                      A project creator marks your application as{' '}
                      <strong className="text-[var(--text-primary)]">Shortlisted</strong> or{' '}
                      <strong className="text-[var(--text-primary)]">Accepted</strong>.
                    </>
                  )}
                </li>
                <li>
                  {isId
                    ? 'Anda menerima undangan kolaborasi langsung dari pemimpin proyek.'
                    : "You accept a project lead's direct collaboration invitation."}
                </li>
              </ul>
            </section>

            <section
              id="privacy-e2ee"
              className="scroll-mt-24 rounded-2xl border border-[var(--sf-emerald)]/30 bg-[var(--bg-surface)] p-6 sm:p-8"
            >
              <h2 className="flex items-center gap-2.5 font-[family-name:var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                <Lock className="h-4 w-4 shrink-0 text-[var(--sf-emerald-soft)]" aria-hidden="true" />
                {isId
                  ? '4. Obrolan Terenkripsi End-to-End (E2EE) & Row Level Security'
                  : '4. End-to-End Encrypted (E2EE) chats & Row Level Security'}
              </h2>
              <div className="mt-3 space-y-3 text-sm leading-6 text-[var(--text-secondary)]">
                <p>
                  {isId ? (
                    <>
                      Pesan lamaran langsung dienkripsi end-to-end di browser klien menggunakan{' '}
                      <strong className="text-[var(--text-primary)]">AES-256-GCM</strong> dengan kunci utas
                      HKDF-SHA-256 dan nonce 96-bit acak per pesan. Hanya ciphertext yang dikirim melalui TLS
                      dan disimpan di basis data kami.
                    </>
                  ) : (
                    <>
                      Direct application messages are encrypted end-to-end in the client browser using{' '}
                      <strong className="text-[var(--text-primary)]">AES-256-GCM</strong> with HKDF-SHA-256
                      thread keys and random 96-bit nonces per message. Only ciphertext is transmitted over
                      TLS and stored in our database.
                    </>
                  )}
                </p>
                <p>
                  {isId
                    ? 'Seluruh tabel basis data menerapkan Supabase Row Level Security (RLS) sehingga lamaran, pitch pribadi, bukti transaksi, dan pesan terenkripsi terisolasi ketat hanya untuk peserta yang berwenang.'
                    : 'All database tables enforce Supabase Row Level Security (RLS) so applications, private pitches, payment receipts, and encrypted messages are strictly isolated to authorized participants.'}
                </p>
              </div>
            </section>

            <section
              id="privacy-rights"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
            >
              <h2 className="flex items-center gap-2.5 font-[family-name:var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                <UserCheck className="h-4 w-4 shrink-0 text-[var(--sf-emerald-soft)]" aria-hidden="true" />
                {isId
                  ? '5. Hak hukum Anda (Pasal 5–13 UU PDP)'
                  : '5. Your statutory rights (Pasal 5–13 UU PDP)'}
              </h2>
              <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
                {isId
                  ? 'Berdasarkan UU No. 27 Tahun 2022, Anda berhak untuk:'
                  : 'Under UU No. 27 Tahun 2022, you have the right to:'}
              </p>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-xs sm:text-sm text-[var(--text-secondary)]">
                <li>
                  {isId
                    ? 'Memperoleh informasi yang jelas tentang tujuan dan dasar hukum pemrosesan data.'
                    : 'Obtain clear information about the purpose and legal basis of data processing.'}
                </li>
                <li>
                  {isId
                    ? 'Mengakses, memperbarui, dan meluruskan informasi profil yang tidak akurat kapan saja.'
                    : 'Access, update, and rectify inaccurate profile information at any time.'}
                </li>
                <li>
                  {isId
                    ? 'Menarik persetujuan, membatasi pemrosesan, atau meminta penghapusan akun & data permanen.'
                    : 'Withdraw consent, restrict processing, or request permanent account & data erasure.'}
                </li>
                <li>
                  {isId
                    ? 'Menerima salinan portabel atas data pribadi Anda berdasarkan permintaan.'
                    : 'Receive a portable copy of your personal data upon request.'}
                </li>
              </ul>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                {isId ? (
                  <>
                    Kelola profil, preferensi notifikasi, atau hapus akun Anda langsung di{' '}
                    <Link
                      href="/settings"
                      className="font-semibold text-[var(--sf-action)] underline underline-offset-2"
                    >
                      Pusat Pengaturan
                    </Link>
                    .
                  </>
                ) : (
                  <>
                    Manage your profile, notification preferences, or delete your account directly in the{' '}
                    <Link
                      href="/settings"
                      className="font-semibold text-[var(--sf-action)] underline underline-offset-2"
                    >
                      Settings Center
                    </Link>
                    .
                  </>
                )}
              </p>
            </section>

            <section
              id="privacy-breach"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
            >
              <h2 className="flex items-center gap-2.5 font-[family-name:var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                <Bell className="h-4 w-4 shrink-0 text-[var(--sf-gold)]" aria-hidden="true" />
                {isId
                  ? '6. Retensi data & pemberitahuan insiden 3×24 jam'
                  : '6. Data retention & 3×24 hour breach notification'}
              </h2>
              <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
                {isId ? (
                  <>
                    Data profil akun disimpan selama akun aktif dan dihapus saat ada permintaan penghapusan.
                    Bukti pembayaran elektronik diarsipkan selama 24 bulan sesuai kewajiban audit niaga dan
                    pajak di Indonesia. Apabila terjadi kegagalan pelindungan data pribadi, SkillForge akan
                    memberi tahu pengguna terdampak dan otoritas pengawas terkait dalam{' '}
                    <strong className="text-[var(--text-primary)]">3×24 jam</strong> sesuai Pasal 46 UU PDP.
                  </>
                ) : (
                  <>
                    Account profile data is retained while your account is active and purged upon deletion
                    request. Electronic payment receipts are archived for 24 months in accordance with
                    Indonesian commercial and tax audit obligations. In the unlikely event of a personal data
                    protection failure, SkillForge will notify affected users and the relevant Indonesian
                    supervisory authority within <strong className="text-[var(--text-primary)]">3×24 hours</strong>{' '}
                    as mandated by Pasal 46 UU PDP.
                  </>
                )}
              </p>
            </section>

            <section
              id="privacy-id-summary"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-6 sm:p-8"
            >
              <h2 className="font-[family-name:var(--font-display)] text-base font-medium text-[var(--text-primary)]">
                Ringkasan Kebijakan Privasi (UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi)
              </h2>
              <p className="mt-3 text-xs leading-5 text-[var(--text-secondary)]">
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
