'use client';

import React from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { ScrollReveal } from '@/components/ScrollReveal';
import { ShieldCheck, Lock, Mail, EyeOff, UserCheck, ChevronLeft } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <div className="flex-1 pb-16 bg-[#0a0f1d] min-h-screen text-slate-100">
      <Navbar />

      <main className="container mx-auto px-4 max-w-4xl py-12 space-y-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-sky-400 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Home
        </Link>

        <ScrollReveal>
          <div className="space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-3 py-1 rounded-full inline-block">
              Privacy Policy
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-white">
              Student Data & Contact Privacy Policy
            </h1>
            <p className="text-xs text-slate-400">
              Last Updated: October 2026 • Effective for all collegiate members
            </p>
          </div>
        </ScrollReveal>

        <div className="p-8 rounded-3xl bg-[#0f172a] border border-[#1e2d4a] shadow-xl space-y-6 text-sm text-slate-300 leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Mail className="w-5 h-5 text-sky-400" />
              1. Campus Email Domain Verification
            </h2>
            <p>
              SkillForge verifies identity using verified university domains (.ac.id, .edu). We strictly ban temporary and disposable email services (such as Guerrilla Mail and Sharklasers) to preserve authenticity across projects. Your academic email is used exclusively for account recovery and transactional project notifications.
            </p>
          </section>

          <section className="space-y-3 border-t border-[#1e2d4a] pt-6">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <EyeOff className="w-5 h-5 text-indigo-400" />
              2. Anti-Leak Contact Reveal Mechanism
            </h2>
            <p>
              Your personal WhatsApp number, Telegram handle, and direct phone contact are sealed from public view. Public visitors and unconfirmed applicants can never scrape or view your personal phone numbers. Direct contact channels and project threads unlock only when:
            </p>
            <ul className="list-disc list-inside space-y-1.5 text-slate-400 pl-2 text-xs">
              <li>A project creator formally marks your application as <strong>Shortlisted</strong> or <strong>Accepted</strong>.</li>
              <li>You accept a project lead&apos;s direct collaboration invitation.</li>
            </ul>
          </section>

          <section className="space-y-3 border-t border-[#1e2d4a] pt-6">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Lock className="w-5 h-5 text-emerald-400" />
              3. Data Encryption & Supabase Storage
            </h2>
            <p>
              SkillForge is powered by Supabase with Row Level Security (RLS) policies enforcing database-level tenant isolation. Application pitches, member applications, and project communications are accessible solely to the project author and the authenticated candidate.
            </p>
          </section>

          <section className="space-y-3 border-t border-[#1e2d4a] pt-6">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-amber-400" />
              4. User Rights & Account Deletion
            </h2>
            <p>
              You maintain total control over your student profile. You can toggle your availability status at any time, update skill tags, or permanently delete your account and associated records in your <Link href="/settings" className="text-sky-400 underline font-semibold">Settings Center</Link>.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
