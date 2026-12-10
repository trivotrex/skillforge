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
      'No. Skill match scores are heuristic guides to help you identify roles matching your tech stack. Final selection decisions remain entirely with the student project leader based on your pitch note, portfolio, and interview.',
    answerId:
      'Tidak. Skor kecocokan adalah panduan heuristik untuk membantumu menemukan peran yang sesuai keahlianmu. Keputusan seleksi akhir sepenuhnya berada di tangan pemimpin proyek berdasarkan catatan pitch, portofolio, dan wawancara.',
  },
  {
    category: 'Projects',
    question: 'What types of projects can be posted on the board?',
    questionId: 'Jenis proyek apa saja yang bisa dipasang di papan peluang?',
    answer:
      'You can recruit for student hackathon teams (GEMASTIK, PKM, ICPC), UKM committees, annual campus arts and music festivals, campus startups, and capstone software projects. Commercial spam and MLMs are prohibited.',
    answerId:
      'Kamu dapat merekrut tim lomba/hackathon mahasiswa (GEMASTIK, PKM, ICPC), kepanitiaan UKM, festival seni dan musik kampus, startup kampus, serta proyek tugas akhir perangkat lunak. Spam komersial dan MLM dilarang.',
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

  return (
    <div className="flex-1 pb-16 bg-[var(--bg-canvas)] min-h-screen text-slate-100">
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
              placeholder={isId ? 'Cari FAQ secara instan…' : 'Search the FAQ instantly…'}
              aria-label={isId ? 'Cari pertanyaan yang sering diajukan' : 'Search frequently asked questions'}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2.5 pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]"
            />
          </div>
        }
      />

      <div className="container mx-auto max-w-5xl px-4 py-14 space-y-10">
        {/* Popular topics */}
        <ScrollReveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TOPICS.map(({ label, labelId, category, icon: Icon }) => (
              <button
                key={label}
                type="button"
                onClick={() => jumpToFaq(category)}
                className="group rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-left transition-colors duration-200 hover:border-[var(--border-hover)] hover:bg-[var(--bg-elevated)] active:scale-[0.99]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--sf-action)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="mt-3 block text-sm font-bold text-[var(--text-primary)]">
                  {isId ? labelId : label}
                </span>
                <span className="mt-1 block text-xs text-[var(--text-muted)]">
                  {isId ? 'Lihat jawaban' : 'Jump to answers'}
                </span>
              </button>
            ))}
          </div>
        </ScrollReveal>

        {/* Category pills */}
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors duration-150 ${
                activeCategory === cat
                  ? 'bg-[var(--sf-action)] text-white'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {isId ? CATEGORY_LABELS_ID[cat] : cat}
            </button>
          ))}
        </div>

        {/* Accordion */}
        <div id="faq-list" className="scroll-mt-24 space-y-3">
          {filteredFaqs.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
              <p className="text-sm font-semibold text-white">
                {isId ? 'Tidak ada pertanyaan yang cocok' : 'No matching questions'}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {isId ? 'Coba kata kunci atau kategori lain.' : 'Try a different search term or category.'}
              </p>
            </div>
          ) : (
            filteredFaqs.map((faq, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={faq.question} className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 p-5 text-left text-sm font-bold text-white transition-colors hover:text-sky-300"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 py-0.5 text-xs font-medium text-slate-400">
                        {isId ? CATEGORY_LABELS_ID[faq.category] : faq.category}
                      </span>
                      <span>{isId ? faq.questionId : faq.question}</span>
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-sky-400' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-[var(--border-subtle)]/60 px-5 pb-5 pt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
                      {isId ? faq.answerId : faq.answer}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Support banner */}
        <div className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-8 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <h3 className="flex items-center gap-2 text-base font-bold text-white">
              <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              {isId ? 'Masih butuh bantuan?' : 'Still need assistance?'}
            </h3>
            <p className="text-xs text-slate-400">
              {isId
                ? 'Tim dukungan kampus kami siap membantu verifikasi institusi atau laporan bug.'
                : 'Our campus support team can help with institutional verification or bug reports.'}
            </p>
          </div>
          <Link href="/contact" className="sf-btn-primary shrink-0 text-xs">
            {isId ? 'Hubungi dukungan kampus' : 'Contact campus support'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
