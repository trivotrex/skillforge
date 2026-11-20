'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ScrollReveal } from '@/components/ScrollReveal';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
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
  answer: string;
  category: 'Verification' | 'Matching' | 'Projects' | 'Privacy';
}

const FAQ_ITEMS: FaqItem[] = [
  {
    category: 'Verification',
    question: 'Why do I need a campus or academic email address to join?',
    answer:
      'SkillForge is built specifically for verified undergraduate and graduate students in Indonesia. Restricting registration to recognized .ac.id and .edu domains preserves institutional trust, stops spam bots, and ensures every applicant is an active student.',
  },
  {
    category: 'Verification',
    question: 'What if my university uses a custom subdomain (e.g., student.ub.ac.id)?',
    answer:
      'All valid academic subdomains are supported. Our verification heuristic automatically extracts and matches your parent university (such as Universitas Brawijaya or Universitas Indonesia) and links your campus scope accordingly.',
  },
  {
    category: 'Matching',
    question: 'How is the Skill Compatibility Match Score calculated?',
    answer:
      'Our matchmaking engine compares the skills listed in your student profile against the required tags specified by the project leader. Exact and related keyword overlaps contribute to your base percentage, while relevant major alignment adds bonus fit weighting.',
  },
  {
    category: 'Matching',
    question: 'Does a 100% skill match guarantee acceptance into a project?',
    answer:
      'No. Skill match scores are heuristic guides to help you identify roles matching your tech stack. Final selection decisions remain entirely with the student project leader based on your pitch note, portfolio, and interview.',
  },
  {
    category: 'Projects',
    question: 'What types of projects can be posted on the board?',
    answer:
      'You can recruit for student hackathon teams (GEMASTIK, PKM, ICPC), UKM committees, annual campus arts and music festivals, campus startups, and capstone software projects. Commercial spam and MLMs are prohibited.',
  },
  {
    category: 'Projects',
    question: 'Can I delete or close a project after all roles are filled?',
    answer:
      'Yes. Project creators can toggle their project between Open and Closed in their Leader Dashboard, or permanently remove the listing with the Delete Project action. Marking a project as Closed automatically closes all child roles.',
  },
  {
    category: 'Privacy',
    question: 'Who can see my personal phone or WhatsApp number?',
    answer:
      'Nobody publicly. Your direct contact details and in-app message threads are strictly sealed until a project leader formally updates your application to Shortlisted or Accepted. This protects you against unsolicited contact.',
  },
  {
    category: 'Privacy',
    question: 'How do I delete my SkillForge student profile and records?',
    answer:
      'You can permanently delete your account at any time in your Settings Center under Danger Zone. This immediately deletes your profile, skills, and application history.',
  },
];

const TOPICS = [
  { label: 'Campus Email Verification', category: 'Verification', icon: GraduationCap },
  { label: 'How Skill Match Works', category: 'Matching', icon: Target },
  { label: 'Posting & Managing Roles', category: 'Projects', icon: Rocket },
  { label: 'Shortlisting & WhatsApp Chat', category: 'Privacy', icon: MessageSquare },
] as const;

const CATEGORIES = ['All', 'Verification', 'Matching', 'Projects', 'Privacy'] as const;

export default function HelpPage() {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [query, setQuery] = useState('');

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQ_ITEMS.filter((faq) => {
      if (activeCategory !== 'All' && faq.category !== activeCategory) return false;
      if (!q) return true;
      return faq.question.toLowerCase().includes(q) || faq.answer.toLowerCase().includes(q);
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
        badge="Help Center & FAQs"
        badgeIcon={HelpCircle}
        title="Frequently asked questions"
        subtitle="Everything about campus domain verification, skill matchmaking, and team recruitment workflows — searchable in one place."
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
              placeholder="Search the FAQ instantly…"
              aria-label="Search frequently asked questions"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2.5 pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]"
            />
          </div>
        }
      />

      <div className="container mx-auto max-w-5xl px-4 py-14 space-y-10">
        {/* Popular topics */}
        <ScrollReveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TOPICS.map(({ label, category, icon: Icon }) => (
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
                  {label}
                </span>
                <span className="mt-1 block text-xs text-[var(--text-muted)]">Jump to answers</span>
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
              {cat}
            </button>
          ))}
        </div>

        {/* Accordion */}
        <div id="faq-list" className="scroll-mt-24 space-y-3">
          {filteredFaqs.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
              <p className="text-sm font-semibold text-white">No matching questions</p>
              <p className="mt-1 text-xs text-slate-400">Try a different search term or category.</p>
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
                        {faq.category}
                      </span>
                      <span>{faq.question}</span>
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-sky-400' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-[var(--border-subtle)]/60 px-5 pb-5 pt-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
                      {faq.answer}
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
              Still need assistance?
            </h3>
            <p className="text-xs text-slate-400">
              Our campus support team can help with institutional verification or bug reports.
            </p>
          </div>
          <Link href="/contact" className="sf-btn-primary shrink-0 text-xs">
            Contact campus support
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
