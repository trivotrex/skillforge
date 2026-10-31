'use client';

import React from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { ScrollReveal } from '@/components/ScrollReveal';
import { FileText, CheckCircle2, AlertTriangle, ShieldCheck, ChevronLeft } from 'lucide-react';

export default function TermsPage() {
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
            <span className="text-xs font-bold uppercase tracking-wider text-sky-400 bg-sky-950/60 border border-sky-800/60 px-3 py-1 rounded-full inline-block">
              Terms of Service
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-white">
              SkillForge Terms & Community Standards
            </h1>
            <p className="text-xs text-slate-400">
              Community guidelines for Indonesian university student collaboration
            </p>
          </div>
        </ScrollReveal>

        <div className="p-8 rounded-3xl bg-[#0f172a] border border-[#1e2d4a] shadow-xl space-y-6 text-sm text-slate-300 leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              1. Collegiate Code of Conduct
            </h2>
            <p>
              SkillForge is designed for academic, extracurricular, and collegiate project recruitment. Users must interact respectfully. Discrimination, offensive pitches, harassment, or dishonesty regarding coursework and technical background will lead to immediate profile suspension.
            </p>
          </section>

          <section className="space-y-3 border-t border-[#1e2d4a] pt-6">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-sky-400" />
              2. Project Posting Guidelines
            </h2>
            <p>
              Projects published on the board must represent genuine campus initiatives, hackathon teams, club activities, or student-led software development. Commercial spam, multi-level marketing schemes, or fraudulent assignments are strictly prohibited.
            </p>
          </section>

          <section className="space-y-3 border-t border-[#1e2d4a] pt-6">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
              3. Prohibition of Disposable Accounts & Impersonation
            </h2>
            <p>
              Members may only register with their authentic student or academic email address. The use of temporary throwaway email domains to bypass identity or spam project boards is a violation of our network terms and results in automated cleanup.
            </p>
          </section>

          <section className="space-y-3 border-t border-[#1e2d4a] pt-6">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-400" />
              4. Disclaimer of Academic & Competition Outcomes
            </h2>
            <p>
              SkillForge provides the skill-matching software and communication infrastructure. Decisions to accept or reject candidates remain under the sole discretion of student project leaders and committees.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
