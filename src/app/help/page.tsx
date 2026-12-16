'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ScrollReveal } from '@/components/ScrollReveal';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { useLanguage } from '@/context/LanguageContext';
import {
  HelpCircle,
  ChevronDown,
  ShieldCheck,
  GraduationCap,
  Target,
  Rocket,
  MessageSquare,
  ArrowRight,
  Search,
} from 'lucide-react';

interface FaqItem {
  question: string;
  questionId: string;
  answer: string;
  answerId: string;
  category: 'Verification' | 'Matching' | 'Projects' | 'Privacy';
}

const CATEGORY_LABELS_ID: Record<'All' | FaqItem['category'], string> = {
  All: 'Semua',
  Verification: 'Verifikasi',
  Matching: 'Pencocokan',
  Projects: 'Proyek',
  Privacy: 'Privasi',
};

const FAQ_ITEMS: FaqItem[] = [
  {
    category: 'Verification',
    question: 'Why do I need a campus or academic email address to join?',
    questionId: 'Mengapa saya membutuhkan email kampus atau akademik untuk bergabung?',
    answer:
      'SkillForge is built specifically for verified undergraduate and graduate students in Indonesia. Restricting registration to recognized .ac.id and .edu domains preserves institutional trust, stops spam bots, and ensures every applicant is an active student.',
    answerId:
      'SkillForge dirancang khusus untuk mahasiswa S1 dan pascasarjana terverifikasi di Indonesia. Pembatasan pendaftaran ke domain .ac.id dan .edu menjaga kepercayaan institusi, mencegah bot spam, dan memastikan setiap pelamar adalah mahasiswa aktif.',
  },
  {
    category: 'Verification',
    question: 'What if my university uses a custom subdomain (e.g., student.ub.ac.id)?',
    questionId: 'Bagaimana jika universitas saya memakai subdomain khusus (mis. student.ub.ac.id)?',
    answer:
      'All valid academic subdomains are supported. Our verification heuristic automatically extracts and matches your parent university (such as Universitas Brawijaya or Universitas Indonesia) and links your campus scope accordingly.',
    answerId:
      'Semua subdomain akademik yang valid didukung. Heuristik verifikasi kami otomatis mengekstrak dan mencocokkan universitas indukmu (seperti Universitas Brawijaya atau Universitas Indonesia) serta menautkan cakupan kampusmu.',
  },
  {
    category: 'Matching',
    question: 'How is the Skill Compatibility Match Score calculated?',
    questionId: 'Bagaimana Skor Kecocokan Skill dihitung?',
    answer:
      'Our matchmaking engine compares the skills listed in your student profile against the required tags specified by the project leader. Exact and related keyword overlaps contribute to your base percentage, while relevant major alignment adds bonus fit weighting.',
    answerId:
      'Mesin pencocokan kami membandingkan skill di profil mahasiswamu dengan tag kebutuhan yang ditentukan pemimpin proyek. Kecocokan kata kunci persis maupun terkait membentuk persentase dasar, sementara kesesuaian jurusan menambah bobot bonus.',
  },
  {
    category: 'Matching',
    question: 'Does a 100% skill match guarantee acceptance into a project?',
    questionId: 'Apakah kecocokan skill 100% menjamin diterima di proyek?',
    answer:
      'No. Skill match scores are heuristic guides to help you identify roles matching your skills. Final selection decisions remain entirely with the student project leader based on your pitch note, portfolio, and interview.',
    answerId:
      'Tidak. Skor kecocokan adalah panduan heuristik untuk membantumu menemukan peran yang sesuai keahlianmu. Keputusan seleksi akhir sepenuhnya berada di tangan pemimpin proyek berdasarkan catatan pitch, portofolio, dan wawancara.',
  },
  {
    category: 'Projects',
    question: 'Is SkillForge free to use?',
    questionId: 'Apakah SkillForge gratis digunakan?',
    answer:
      'Yes. Campus Explorer is free forever — you can browse every campus, project, and talent profile, post an active project, and apply to open roles at Rp 0. Optional Plus and Pro memberships are available via one-time QRIS (no auto-renew) if you need higher limits or priority visibility.',
    answerId:
      'Ya. Paket Penjelajah Kampus gratis selamanya — kamu dapat menjelajahi semua kampus, proyek, dan profil talenta, memasang proyek aktif, serta melamar peran terbuka dengan Rp 0. Keanggotaan opsional Plus dan Pro tersedia lewat pembayaran QRIS sekali bayar (tanpa auto-debit) jika kamu butuh kuota lebih besar atau visibilitas prioritas.',
  },
  {
    category: 'Projects',
    question: 'What types of projects can be posted on the board?',
    questionId: 'Jenis proyek apa saja yang bisa dipasang di papan peluang?',
    answer:
      'You can recruit for student competition teams (PKM, business case, design, hackathon), UKM committees, campus arts and music festivals, student ventures, and capstone or research projects. Commercial spam and MLMs are prohibited.',
    answerId:
      'Kamu dapat merekrut tim kompetisi mahasiswa (PKM, business case, desain, hackathon), kepanitiaan UKM, festival seni dan musik kampus, usaha mahasiswa, serta proyek tugas akhir atau riset. Spam komersial dan MLM dilarang.',
  },
  {
    category: 'Projects',
    question: 'Can I delete or close a project after all roles are filled?',
    questionId: 'Bisakah saya menghapus atau menutup proyek setelah semua peran terisi?',
    answer:
      'Yes. Project creators can toggle their project between Open and Closed in their Leader Dashboard, or permanently remove the listing with the Delete Project action. Marking a project as Closed automatically closes all child roles.',
    answerId:
      'Ya. Pembuat proyek dapat mengubah status proyek antara Terbuka dan Ditutup di Dasbor Pemimpin, atau menghapus daftar secara permanen dengan aksi Hapus Proyek. Menutup proyek otomatis menutup semua peran di dalamnya.',
  },
  {
    category: 'Privacy',
    question: 'Who can see my personal phone or WhatsApp number?',
    questionId: 'Siapa yang dapat melihat nomor telepon atau WhatsApp pribadi saya?',
    answer:
      'Nobody publicly. Your direct contact details and in-app message threads are strictly sealed until a project leader formally updates your application to Shortlisted or Accepted. This protects you against unsolicited contact.',
    answerId:
      'Tidak seorang pun secara publik. Detail kontak langsung dan utas pesan dalam aplikasi disegel rapat hingga pemimpin proyek memperbarui status lamaranmu menjadi Terpilih atau Diterima. Ini melindungimu dari kontak yang tidak diinginkan.',
  },
  {
    category: 'Privacy',
    question: 'How do I delete my SkillForge student profile and records?',
    questionId: 'Bagaimana cara menghapus profil mahasiswa dan data SkillForge saya?',
    answer:
      'You can permanently delete your account at any time in your Settings Center under Danger Zone. This immediately deletes your profile, skills, and application history.',
    answerId:
      'Kamu dapat menghapus akun secara permanen kapan saja di Pusat Pengaturan pada bagian Zona Berbahaya. Tindakan ini langsung menghapus profil, daftar skill, dan riwayat lamaranmu.',
  },
];

const TOPICS = [
  { label: 'Campus Email Verification', labelId: 'Verifikasi Email Kampus', category: 'Verification', icon: GraduationCap },
  { label: 'How Skill Match Works', labelId: 'Cara Kerja Skill Match', category: 'Matching', icon: Target },
  { label: 'Posting & Managing Roles', labelId: 'Membuat & Kelola Peran', category: 'Projects', icon: Rocket },
  { label: 'Shortlisting & WhatsApp Chat', labelId: 'Seleksi & Chat WhatsApp', category: 'Privacy', icon: MessageSquare },
] as const;

const CATEGORIES = ['All', 'Verification', 'Matching', 'Projects', 'Privacy'] as const;

export default function HelpPage() {
  const { isId } = useLanguage();
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [query, setQuery] = useState('');

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQ_ITEMS.filter((faq) => {
      if (activeCategory !== 'All' && faq.category !== activeCategory) return false;
      if (!q) return true;
      return (
        faq.question.toLowerCase().includes(q) ||
        faq.answer.toLowerCase().includes(q) ||
        faq.questionId.toLowerCase().includes(q) ||
        faq.answerId.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, query]);

  useEffect(() => {
    setOpenIndex(filteredFaqs.length > 0 ? 0 : null);
  }, [activeCategory, query, filteredFaqs.length]);

  const jumpToFaq = (category: string) => {
    setActiveCategory(category);
    document.getElementById('faq-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: FAQ_ITEMS.length };
    FAQ_ITEMS.forEach((item) => {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    });
    return counts;
  }, []);

  return (
    <div className="flex-1 min-h-screen bg-[var(--bg-canvas)] pb-16 text-[var(--text-primary)]">
      <PageHeroHeader
        badge={isId ? 'Pusat Bantuan & FAQ' : 'Help Center & FAQs'}
        badgeIcon={HelpCircle}
        title={isId ? 'Pertanyaan yang sering diajukan' : 'Frequently asked questions'}
        subtitle={
          isId
            ? 'Semua tentang verifikasi domain kampus, pencocokan skill, dan alur rekrutmen tim — mudah dicari di satu tempat.'
            : 'Everything about campus domain verification, skill matchmaking, and team recruitment workflows — searchable in one place.'
        }
        accentVariant={4}
        actions={
          <div className="relative w-full max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={isId ? 'Cari FAQ' : 'Search FAQ'}
              aria-label={isId ? 'Cari pertanyaan yang sering diajukan' : 'Search frequently asked questions'}
              className="w-full rounded-xl border border-[var(--sf-field-border)] bg-[var(--bg-canvas)] py-2.5 pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/25"
            />
          </div>
        }
        accent={
          <div className="overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] px-6 py-3.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {isId ? 'Direktori topik' : 'Knowledge directory'}
              </span>
              <span className="font-mono text-xs tabular-nums text-[var(--sf-action)]">
                {FAQ_ITEMS.length} {isId ? 'panduan' : 'guides'}
              </span>
            </div>
            <div className="divide-y divide-[var(--border-subtle)]">
              {TOPICS.map(({ label, labelId, category, icon: Icon }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => jumpToFaq(category)}
                  className="group flex w-full items-center justify-between gap-3 px-6 py-3.5 text-left transition-colors hover:bg-[var(--bg-surface)]"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--sf-action)]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="truncate text-sm font-medium text-[var(--text-primary)]">
                      {isId ? labelId : label}
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-2 font-mono text-xs tabular-nums text-[var(--text-muted)] group-hover:text-[var(--sf-action)]">
                    {categoryCounts[category] ?? 0}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        }
      />

      <div className="container mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6">
        {/* Asymmetric category rail + typographic FAQ list */}
        <div className="grid gap-8 lg:grid-cols-[minmax(0,240px)_minmax(0,1fr)] lg:gap-12">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              {isId ? 'Filter kategori' : 'Filter by topic'}
            </p>
            <div className="mt-3 flex flex-wrap gap-2 lg:flex-col lg:gap-1">
              {CATEGORIES.map((cat) => {
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-xs font-medium transition-colors duration-150 ${
                      active
                        ? 'bg-[var(--bg-surface)] text-[var(--sf-action)] ring-1 ring-[var(--border-subtle)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>{isId ? CATEGORY_LABELS_ID[cat] : cat}</span>
                    <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                      {categoryCounts[cat] ?? 0}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Accordion */}
          <div id="faq-list" className="scroll-mt-24">
            {filteredFaqs.length === 0 ? (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {isId ? 'Tidak ada pertanyaan yang cocok' : 'No matching questions'}
                </p>
                <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                  {isId ? 'Coba kata kunci atau kategori lain.' : 'Try a different search term or category.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                {filteredFaqs.map((faq, idx) => {
                  const isOpen = openIndex === idx;
                  return (
                    <div key={faq.question}>
                      <button
                        type="button"
                        onClick={() => setOpenIndex(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-[var(--bg-inset)]/60"
                      >
                        <span className="min-w-0">
                          <span className="block text-sm font-medium leading-6 text-[var(--text-primary)] sm:text-base">
                            {isId ? faq.questionId : faq.question}
                          </span>
                          <span className="mt-1 inline-block text-xs text-[var(--text-muted)]">
                            {isId ? CATEGORY_LABELS_ID[faq.category] : faq.category}
                          </span>
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-150 ${
                            isOpen ? 'rotate-180 text-[var(--sf-action)]' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                      {isOpen && (
                        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-inset)]/40 px-6 py-5 text-sm leading-6 text-[var(--text-secondary)]">
                          {isId ? faq.answerId : faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Support banner */}
        <ScrollReveal>
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="space-y-1.5">
              <h2 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-medium text-[var(--text-primary)]">
                <ShieldCheck className="h-4 w-4 text-[var(--sf-emerald-soft)]" aria-hidden="true" />
                {isId ? 'Masih butuh bantuan?' : 'Still need assistance?'}
              </h2>
              <p className="text-sm leading-6 text-[var(--text-secondary)]">
                {isId
                  ? 'Tim dukungan kampus kami siap membantu verifikasi institusi atau laporan bug.'
                  : 'Our campus support team can help with institutional verification or bug reports.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link href="/pricing" className="sf-btn-secondary shrink-0 text-xs">
                {isId ? 'Lihat paket & harga' : 'View plans & pricing'}
              </Link>
              <Link href="/contact" className="sf-btn-primary shrink-0 text-xs">
                {isId ? 'Hubungi dukungan kampus' : 'Contact campus support'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </div>
  );
}
