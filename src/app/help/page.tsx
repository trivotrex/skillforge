'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ScrollReveal } from '@/components/ScrollReveal';
import {
  HelpCircle,
  ChevronDown,
  ShieldCheck,
  Sparkles,
  Users,
  Briefcase,
  Mail,
  ChevronLeft,
  ArrowRight,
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
      'All valid academic subdomains are supported. Our institutional verification heuristic automatically extracts and matches your parent university (such as Universitas Brawijaya or Universitas Indonesia) and links your campus scope accordingly.',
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
      'You can recruit for student hackathon teams (GEMASTIK, PKM, ICPC), UKM committees, annual campus arts/music fests, campus startups, and capstone software projects. Non-educational commercial spam and MLMs are prohibited.',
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

export default function HelpPage() {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const categories = ['All', 'Verification', 'Matching', 'Projects', 'Privacy'];

  const filteredFaqs =
    activeCategory === 'All'
      ? FAQ_ITEMS
      : FAQ_ITEMS.filter((f) => f.category === activeCategory);

  return (
    <div className="flex-1 pb-16 bg-[#0a0f1d] min-h-screen text-slate-100">
      <main className="container mx-auto px-4 max-w-4xl py-12 space-y-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-sky-400 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Projects Board
        </Link>

        <ScrollReveal>
          <div className="space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-400 bg-sky-950/60 border border-sky-800/60 px-3 py-1 rounded-full inline-block">
              Help Center & FAQs
            </span>
            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Frequently Asked Questions
            </h1>
            <p className="text-sm text-slate-400 max-w-xl leading-relaxed">
              Everything you need to know about campus domain verification, skill compatibility matchmaking, and team recruitment workflows.
            </p>
          </div>
        </ScrollReveal>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeCategory === cat
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'bg-[#0f172a] text-slate-400 hover:text-white border border-[#1e2d4a]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Accordion FAQ list */}
        <div className="space-y-3">
          {filteredFaqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={faq.question}
                className="rounded-2xl border border-[#1e2d4a] bg-[#0f172a] overflow-hidden transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full text-left p-5 flex items-center justify-between gap-4 font-bold text-sm text-white hover:text-sky-300 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[#16223e] text-slate-400 border border-[#24375b]">
                      {faq.category}
                    </span>
                    <span>{faq.question}</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-sky-400' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-[#1e2d4a]/60">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Support Banner */}
        <div className="p-8 rounded-3xl bg-[#0c1427] border border-[#1e2d4a] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-bold text-white text-base">Still have questions or need assistance?</h3>
            <p className="text-xs text-slate-400">
              Our campus support team is available to assist with institutional verification or bug reports.
            </p>
          </div>
          <Link
            href="/contact"
            className="sf-button-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold shrink-0"
          >
            Contact Campus Support <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </main>
    </div>
  );
}
