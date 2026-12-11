'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { StickyToc, type TocSection } from '@/components/ui/StickyToc';
import { useLanguage } from '@/context/LanguageContext';
import {
  FileText,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Users,
  Lock,
  Scale,
} from 'lucide-react';

export default function TermsPage() {
  const { isId } = useLanguage();

  const sections: TocSection[] = useMemo(
    () =>
      isId
        ? [
            { id: 'terms-conduct', title: '1. Kode etik' },
            { id: 'terms-posting', title: '2. Panduan posting' },
            { id: 'terms-accounts', title: '3. Identitas mahasiswa asli' },
            { id: 'terms-e2ee', title: '4. Obrolan E2EE' },
            { id: 'terms-ite', title: '5. Kepatuhan UU ITE & UU PDP' },
            { id: 'terms-transactions', title: '6. Transaksi elektronik (UUPK)' },
            { id: 'refund', title: '7. Pengembalian dana & hukum' },
            { id: 'terms-id-summary', title: 'Ringkasan Hukum (ID)' },
          ]
        : [
            { id: 'terms-conduct', title: '1. Code of conduct' },
            { id: 'terms-posting', title: '2. Posting guidelines' },
            { id: 'terms-accounts', title: '3. Real student identity' },
            { id: 'terms-e2ee', title: '4. End-to-End Encrypted chats' },
            { id: 'terms-ite', title: '5. UU ITE & UU PDP compliance' },
            { id: 'terms-transactions', title: '6. Electronic transactions (UUPK)' },
            { id: 'refund', title: '7. Refund, disputes & governing law' },
            { id: 'terms-id-summary', title: 'Ringkasan Hukum (ID)' },
          ],
    [isId]
  );

  const tldr = isId
    ? [
        {
          icon: Lock,
          title: 'Obrolan Terenkripsi End-to-End',
          body: 'Obrolan proyek langsung dienkripsi di sisi klien dengan AES-256-GCM sehingga hanya Anda dan kolaborator yang dapat membacanya.',
        },
        {
          icon: Scale,
          title: 'Patuh UU ITE & UU PDP',
          body: 'Tunduk pada hukum Indonesia (UU No. 1/2024 ITE, UU No. 27/2022 PDP, PP No. 71/2019 PSTE, dan UU No. 8/1999 UUPK).',
        },
        {
          icon: ShieldCheck,
          title: 'Identitas mahasiswa asli',
          body: 'Email akademik terverifikasi menjaga keaslian jaringan. Pelecehan, penipuan, ujaran kebencian, dan spam dilarang keras.',
        },
      ]
    : [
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

  return (
    <div className="flex-1 pb-16 bg-[var(--bg-canvas)] min-h-screen text-[var(--text-primary)]">
      <PageHeroHeader
        badge={
          isId
            ? 'Syarat & Ketentuan · Patuh UU ITE & UU PDP · November 2026'
            : 'Terms of Service · UU ITE & UU PDP Compliant · November 2026'
        }
        badgeIcon={FileText}
        title={isId ? 'Syarat Layanan & Kepatuhan Hukum' : 'Terms of Service & Legal Compliance'}
        subtitle={
          isId
            ? 'Aturan jelas untuk kolaborasi antarmahasiswa, komunikasi terenkripsi end-to-end, serta kepatuhan terhadap hukum Informasi Elektronik, Perlindungan Konsumen, dan Pelindungan Data Pribadi di Indonesia.'
            : 'Clear rules for collegiate collaboration, end-to-end encrypted communications, and compliance with Indonesian Electronic Information, Consumer Protection, and Personal Data Protection laws.'
        }
        accentVariant={3}
        accent={
          <div className="overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] px-6 py-3.5">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                <Scale className="h-3.5 w-3.5 text-[var(--sf-gold)]" aria-hidden="true" />
                {isId ? 'Kepatuhan regulasi' : 'Regulatory compliance'}
              </span>
              <span className="rounded-md border border-[var(--sf-gold)]/35 bg-[var(--sf-gold)]/10 px-2 py-0.5 font-mono text-xs text-[var(--sf-gold)]">
                ID Law
              </span>
            </div>

            <div className="px-6 py-5">
              <p className="text-xs text-[var(--text-muted)]">
                {isId ? 'Yurisdiksi yang berlaku' : 'Governing jurisdiction'}
              </p>
              <p className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
                {isId ? 'Republik Indonesia' : 'Republic of Indonesia'}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-xs text-[var(--text-secondary)]">
                  UU ITE 1/2024
                </span>
                <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-xs text-[var(--text-secondary)]">
                  UU PDP 27/2022
                </span>
                <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-xs text-[var(--text-secondary)]">
                  UUPK 8/1999
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 divide-x divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs">
              <div className="px-6 py-3.5">
                <p className="text-[var(--text-muted)]">{isId ? 'Takedown laporan' : 'Takedown SLA'}</p>
                <p className="mt-1 font-mono font-medium tabular-nums text-[var(--text-primary)]">
                  {isId ? '≤ 1×24 jam' : '≤ 1×24 hours'}
                </p>
              </div>
              <div className="px-6 py-3.5">
                <p className="text-[var(--text-muted)]">{isId ? 'Pengajuan refund' : 'Refund window'}</p>
                <p className="mt-1 font-mono font-medium tabular-nums text-[var(--text-primary)]">
                  {isId ? '7 hari kalender' : '7 calendar days'}
                </p>
              </div>
            </div>
          </div>
        }
      />

      <div className="container mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {tldr.map(({ icon: Icon, title, body }, idx) => (
            <div key={title} className="p-6">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-[var(--sf-action)] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <Icon className="h-4 w-4 text-[var(--sf-action)]" aria-hidden="true" />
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
              id="terms-conduct"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
            >
              <h2 className="flex items-center gap-2.5 font-[family-name:var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                <Users className="h-4 w-4 shrink-0 text-[var(--sf-emerald-soft)]" aria-hidden="true" />
                {isId ? '1. Kode etik mahasiswa' : '1. Collegiate code of conduct'}
              </h2>
              <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
                {isId
                  ? 'SkillForge adalah platform kolaborasi kampus untuk rekrutmen proyek akademik, organisasi, lomba/hackathon, riset, dan startup mahasiswa. Diskriminasi, pelecehan, pencemaran nama baik, doxxing, penyamaran, atau ketidakjujuran mengenai rekam jejak akademik dan kredensial teknis berakibat penangguhan atau penghentian akun seketika.'
                  : 'SkillForge is a collegiate collaboration platform for academic, extracurricular, hackathon, research, and student startup recruitment. Discrimination, harassment, defamation, doxxing, impersonation, or dishonesty about coursework and technical credentials result in immediate account suspension or permanent termination.'}
              </p>
            </section>

            <section
              id="terms-posting"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
            >
              <h2 className="flex items-center gap-2.5 font-[family-name:var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--sf-action)]" aria-hidden="true" />
                {isId
                  ? '2. Panduan posting proyek & kekayaan intelektual'
                  : '2. Project posting guidelines & intellectual property'}
              </h2>
              <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
                {isId
                  ? 'Proyek harus mewakili inisiatif kampus yang nyata, tim hackathon, UKM/BEM, kelompok riset, atau rintisan perangkat lunak mahasiswa. Spam komersial, multi-level marketing (MLM), skema ilegal, joki tugas akademik, dan daftar palsu dilarang keras. Hak kekayaan intelektual yang dihasilkan dalam tim tetap dimiliki oleh mahasiswa penciptanya sesuai kesepakatan tim.'
                  : 'Projects must represent genuine campus initiatives, hackathon teams, student organizations (UKM/BEM), research groups, or student-led software ventures. Commercial spam, multi-level marketing (MLM), illegal schemes, academic cheating / joki tugas, and fraudulent listings are strictly prohibited. Intellectual property created within a team remains owned by its respective student creators under their team agreement.'}
              </p>
            </section>

            <section
              id="terms-accounts"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
            >
              <h2 className="flex items-center gap-2.5 font-[family-name:var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--sf-gold)]" aria-hidden="true" />
                {isId
                  ? '3. Identitas mahasiswa asli & keamanan akun'
                  : '3. Real student identity & account security'}
              </h2>
              <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
                {isId ? (
                  <>
                    Anggota mendaftar dengan alamat email mahasiswa atau akademik asli (seperti{' '}
                    <code className="rounded bg-[var(--bg-inset)] px-1.5 py-0.5 text-xs">.ac.id</code> atau{' '}
                    <code className="rounded bg-[var(--bg-inset)] px-1.5 py-0.5 text-xs">.edu</code>).
                    Domain email sementara atau sekali pakai untuk melewati verifikasi identitas diblokir otomatis.
                    Anda bertanggung jawab menjaga keamanan kredensial masuk dan sesi Anda.
                  </>
                ) : (
                  <>
                    Members register with an authentic student or academic email address (such as{' '}
                    <code className="rounded bg-[var(--bg-inset)] px-1.5 py-0.5 text-xs">.ac.id</code> or{' '}
                    <code className="rounded bg-[var(--bg-inset)] px-1.5 py-0.5 text-xs">.edu</code>).
                    Disposable or temporary email domains used to bypass identity verification are blocked
                    automatically. You are responsible for safeguarding your login credentials and session.
                  </>
                )}
              </p>
            </section>

            <section
              id="terms-e2ee"
              className="scroll-mt-24 rounded-2xl border border-[var(--sf-emerald)]/30 bg-[var(--bg-surface)] p-6 sm:p-8"
            >
              <h2 className="flex items-center gap-2.5 font-[family-name:var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                <Lock className="h-4 w-4 shrink-0 text-[var(--sf-emerald-soft)]" aria-hidden="true" />
                {isId
                  ? '4. Komunikasi Terenkripsi End-to-End (E2EE)'
                  : '4. End-to-End Encrypted (E2EE) communications'}
              </h2>
              <div className="mt-3 space-y-3 text-sm leading-6 text-[var(--text-secondary)]">
                <p>
                  {isId ? (
                    <>
                      Pesan langsung dalam aplikasi antara pemimpin proyek dan pelamar terpilih atau diterima
                      dilindungi oleh{' '}
                      <strong className="text-[var(--text-primary)]">Enkripsi End-to-End AES-256-GCM</strong>{' '}
                      sisi klien yang diturunkan melalui HKDF-SHA-256 di browser sebelum pengiriman. Basis
                      data dan relay jaringan hanya memproses ciphertext terotentikasi.
                    </>
                  ) : (
                    <>
                      In-app direct messages between project leads and shortlisted or accepted applicants are
                      protected with client-side <strong className="text-[var(--text-primary)]">AES-256-GCM End-to-End Encryption</strong>{' '}
                      derived via HKDF-SHA-256 in the browser before transmission. Database storage and
                      network relays only process authenticated ciphertext.
                    </>
                  )}
                </p>
                <p>
                  {isId ? (
                    <>
                      Peserta dapat memverifikasi sesi terenkripsi melalui{' '}
                      <strong className="text-[var(--text-primary)]">Nomor Keamanan Utas</strong> di laci
                      pesan. Karena pesan terenkripsi end-to-end, SkillForge tidak dapat mendekripsi utas
                      pribadi; namun jika pengguna melaporkan penyalahgunaan atau konten melanggar hukum dengan
                      bukti sukarela, kami akan menyelidiki dan mengambil tindakan penegakan akun sesuai hukum
                      Indonesia.
                    </>
                  ) : (
                    <>
                      Participants can verify their encrypted session using the in-drawer{' '}
                      <strong className="text-[var(--text-primary)]">Thread Safety Number</strong>. Because
                      messages are end-to-end encrypted, SkillForge cannot decrypt private threads; however,
                      if a user reports abusive or unlawful content and voluntarily provides evidence, we will
                      investigate and take account-level enforcement action in accordance with Indonesian law.
                    </>
                  )}
                </p>
              </div>
            </section>

            <section
              id="terms-ite"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
            >
              <h2 className="flex items-center gap-2.5 font-[family-name:var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                <Scale className="h-4 w-4 shrink-0 text-[var(--sf-action)]" aria-hidden="true" />
                {isId
                  ? '5. Kepatuhan regulasi Indonesia (UU ITE, PP PSTE & UU PDP)'
                  : '5. Indonesian regulatory compliance (UU ITE, PP PSTE & UU PDP)'}
              </h2>
              <div className="mt-3 space-y-3 text-sm leading-6 text-[var(--text-secondary)]">
                <p>
                  {isId
                    ? 'SkillForge beroperasi sebagai Penyelenggara Sistem Elektronik (PSE) yang mematuhi peraturan perundang-undangan Indonesia:'
                    : 'SkillForge operates as an Electronic System Operator (Penyelenggara Sistem Elektronik / PSE) adhering to Indonesian statutory regulations:'}
                </p>
                <ul className="list-disc space-y-1.5 pl-5 text-xs sm:text-sm">
                  <li>
                    <strong className="text-[var(--text-primary)]">
                      UU No. 11 Tahun 2008 jo. UU No. 19 Tahun 2016 jo. UU No. 1 Tahun 2024 (UU ITE):
                    </strong>{' '}
                    {isId
                      ? 'Pengguna dilarang keras mengirimkan, memposting, atau menyebarkan konten yang melanggar kesusilaan, perjudian, pencemaran nama baik (Pasal 27A), pemerasan, penipuan konsumen, ujaran kebencian / SARA (Pasal 28), atau akses ilegal sistem (Pasal 30).'
                      : 'Users are strictly prohibited from transmitting, posting, or distributing content that violates decency, gambling, defamation (Pasal 27A), extortion, consumer fraud, hate speech / SARA (Pasal 28), or unauthorized system access (Pasal 30).'}
                  </li>
                  <li>
                    <strong className="text-[var(--text-primary)]">
                      PP No. 71 Tahun 2019 (PP PSTE):
                    </strong>{' '}
                    {isId
                      ? 'Kontrak elektronik, kotak centang persetujuan digital, dan log transaksi bertanda waktu merupakan alat bukti elektronik yang sah. Laporan penghapusan konten terlarang yang terverifikasi diproses dalam 1×24 jam.'
                      : 'Electronic contracts, digital consent checkboxes, and timestamped transaction logs are valid electronic evidence. Verified takedown notices for unlawful content are processed within 1×24 hours.'}
                  </li>
                  <li>
                    <strong className="text-[var(--text-primary)]">
                      UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP):
                    </strong>{' '}
                    {isId ? (
                      <>
                        Data pribadi diproses ketat atas dasar persetujuan eksplisit dan kebutuhan kontraktual.
                        Lihat{' '}
                        <Link href="/privacy" className="font-semibold text-[var(--sf-action)] underline">
                          Kebijakan Privasi
                        </Link>{' '}
                        kami untuk hak subjek data Anda secara lengkap.
                      </>
                    ) : (
                      <>
                        Personal data is processed strictly on explicit consent and contractual necessity. See
                        our{' '}
                        <Link href="/privacy" className="font-semibold text-[var(--sf-action)] underline">
                          Privacy Policy
                        </Link>{' '}
                        for your full statutory data subject rights.
                      </>
                    )}
                  </li>
                </ul>
                <p className="text-xs text-[var(--text-muted)]">
                  {isId ? (
                    <>
                      Untuk melaporkan konten terlarang, pelecehan, atau permintaan penghapusan hukum, kirim email ke{' '}
                      <a
                        href="mailto:na.bonafena@gmail.com"
                        className="font-semibold text-[var(--sf-action)] underline"
                      >
                        na.bonafena@gmail.com
                      </a>{' '}
                      dengan subjek &ldquo;[Legal / Abuse Report]&rdquo;.
                    </>
                  ) : (
                    <>
                      To report prohibited content, harassment, or legal takedown requests, email{' '}
                      <a
                        href="mailto:na.bonafena@gmail.com"
                        className="font-semibold text-[var(--sf-action)] underline"
                      >
                        na.bonafena@gmail.com
                      </a>{' '}
                      with subject &ldquo;[Legal / Abuse Report]&rdquo;.
                    </>
                  )}
                </p>
              </div>
            </section>

            <section
              id="terms-transactions"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
            >
              <h2 className="flex items-center gap-2.5 font-[family-name:var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--sf-emerald-soft)]" aria-hidden="true" />
                {isId
                  ? '6. Ketentuan transaksi daring (UU No. 8 Tahun 1999 — UUPK)'
                  : '6. Online transaction terms (UU No. 8 Tahun 1999 — UUPK)'}
              </h2>
              <div className="mt-3 space-y-3 text-sm leading-6 text-[var(--text-secondary)]">
                <p>
                  {isId ? (
                    <>
                      Plus tersedia seharga <strong className="tabular-nums text-[var(--text-primary)]">Rp 15.000/bln</strong>, Pro seharga{' '}
                      <strong className="tabular-nums text-[var(--text-primary)]">Rp 25.000/bln</strong>, dan Boost Proyek 7 hari seharga{' '}
                      <strong className="tabular-nums text-[var(--text-primary)]">Rp 20.000</strong>. Seluruhnya adalah fitur perangkat lunak digital (SaaS) — bukan barang fisik, saldo dompet digital, atau pengisian pulsa.
                    </>
                  ) : (
                    <>
                      Plus is available at <strong className="tabular-nums text-[var(--text-primary)]">Rp 15.000/mo</strong>, Pro at{' '}
                      <strong className="tabular-nums text-[var(--text-primary)]">Rp 25.000/mo</strong>, and 7-day Project Boost at{' '}
                      <strong className="tabular-nums text-[var(--text-primary)]">Rp 20.000</strong>. All are digital software (SaaS) features — not physical goods, digital wallet balances, or credit top-ups.
                    </>
                  )}
                </p>
                <p>
                  {isId
                    ? 'Sesuai Undang-Undang Perlindungan Konsumen Indonesia (UUPK), seluruh harga tercantum transparan dalam Rupiah (IDR) dan sudah termasuk PPN. SkillForge tidak menambahkan biaya gateway tersembunyi, biaya admin, atau biaya tambahan checkout. Bukti transaksi digital tetap dapat diakses di Pengaturan dan diarsipkan minimal 24 bulan.'
                    : 'In compliance with Indonesian Consumer Protection Law (UUPK), all listed prices are transparent in Indonesian Rupiah (IDR) and include VAT (PPN). SkillForge adds zero hidden gateway fees, admin charges, or checkout surcharges. Digital receipts remain accessible in Settings and are archived for at least 24 months.'}
                </p>
              </div>
            </section>

            <section
              id="refund"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
            >
              <h2 className="flex items-center gap-2.5 font-[family-name:var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--sf-gold)]" aria-hidden="true" />
                {isId
                  ? '7. Pembatalan, pengembalian dana, sengketa & hukum yang berlaku'
                  : '7. Cancellation, refund, disputes & governing law'}
              </h2>
              <div className="mt-3 space-y-3 text-sm leading-6 text-[var(--text-secondary)]">
                <p>
                  {isId ? (
                    <>
                      Jika terjadi penagihan ganda atau kendala teknis membuat keanggotaan berbayar atau Boost Proyek tidak aktif dalam 24 jam, Anda dapat mengajukan pengembalian dana penuh secara manual dalam 7 hari kalender melalui email ke{' '}
                      <a href="mailto:na.bonafena@gmail.com" className="font-semibold text-[var(--sf-action)] underline">
                        na.bonafena@gmail.com
                      </a>{' '}
                      dengan menyertakan Order ID dan bukti pembayaran.
                    </>
                  ) : (
                    <>
                      If a duplicate charge occurs or a technical issue prevents your paid membership or
                      Project Boost from activating within 24 hours, you may request a full manual refund
                      within 7 calendar days by emailing{' '}
                      <a href="mailto:na.bonafena@gmail.com" className="font-semibold text-[var(--sf-action)] underline">
                        na.bonafena@gmail.com
                      </a>{' '}
                      with your Order ID and payment proof.
                    </>
                  )}
                </p>
                <p>
                  {isId
                    ? 'Pengembalian dana yang disetujui diproses dalam 5–14 hari kerja sesuai bank penerbit atau penyedia e-wallet Anda. Anda dapat membatalkan keanggotaan kapan saja dari Pengaturan; keanggotaan tidak diperpanjang otomatis.'
                    : 'Approved refunds are processed within 5–14 business days according to your issuing bank or e-wallet provider. You can cancel your membership anytime from Settings; memberships do not auto-renew.'}
                </p>
                <p>
                  {isId ? (
                    <>
                      Syarat ini diatur oleh dan ditafsirkan sesuai hukum{' '}
                      <strong className="text-[var(--text-primary)]">Republik Indonesia</strong>. Setiap sengketa diselesaikan terlebih dahulu secara musyawarah untuk mufakat dalam 30 hari, dan jika belum selesai, diselesaikan di bawah yurisdiksi hukum Indonesia.
                    </>
                  ) : (
                    <>
                      These Terms are governed by and construed in accordance with the laws of the{' '}
                      <strong className="text-[var(--text-primary)]">Republic of Indonesia</strong>. Any
                      dispute shall first be resolved amicably (musyawarah untuk mufakat) within 30 days, and
                      if unresolved, settled under Indonesian jurisdiction.
                    </>
                  )}
                </p>
              </div>
            </section>

            <section
              id="terms-id-summary"
              className="scroll-mt-24 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-6 sm:p-8"
            >
              <h2 className="font-[family-name:var(--font-display)] text-base font-medium text-[var(--text-primary)]">
                Ringkasan Kepatuhan Hukum Indonesia (UU ITE, UU PDP &amp; UUPK)
              </h2>
              <div className="mt-3 space-y-2.5 text-xs leading-5 text-[var(--text-secondary)]">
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
