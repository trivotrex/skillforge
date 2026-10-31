'use client';

import React from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { ScrollReveal } from '@/components/ScrollReveal';
import {
  Compass,
  GraduationCap,
  Sparkles,
  ShieldCheck,
  Users,
  Target,
  ArrowRight,
  Building2,
} from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="flex-1 pb-16 bg-[#0a0f1d] min-h-screen text-slate-100">
      <Navbar />

      <main className="container mx-auto px-4 max-w-4xl py-12 space-y-12">
        <ScrollReveal>
          <div className="text-center space-y-4 max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-400 bg-sky-950/60 border border-sky-800/60 px-3 py-1 rounded-full">
              About SkillForge
            </span>
            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Bridging Campus Talent & Real Student Projects
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              SkillForge is Indonesia&apos;s campus-first recruitment and skill-matching platform designed for undergraduate builders, UKM organizers, and hackathon teams.
            </p>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-3xl bg-[#0f172a] border border-[#1e2d4a] shadow-lg space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-600/20 text-sky-400 border border-blue-500/30 flex items-center justify-center">
              <Building2 className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-white text-base">Verified Campus Network</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Domain-verified student profiles across UI, ITB, BINUS, UGM, UNAIR, UB, and partner colleges prevent spam and protect student trust.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-[#0f172a] border border-[#1e2d4a] shadow-lg space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-white text-base">Smart Matchmaking</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Our skill compatibility engine scores technical and soft skills against position requirements, showing candidates where they fit best.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-[#0f172a] border border-[#1e2d4a] shadow-lg space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-white text-base">Privacy-Safe Messaging</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Direct contact channels and project message threads unlock only once a candidate is Shortlisted or Accepted, eliminating unsolicited outreach.
            </p>
          </div>
        </div>

        <div className="p-8 rounded-3xl bg-[#0c1427] border border-[#1e2d4a] space-y-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Target className="w-5 h-5 text-sky-400" />
            Our Mission
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Every semester, thousands of Indonesian university students seek teammates for national competitions (PKM, GEMASTIK, ICPC), campus clubs, and independent startups. Traditional group chats and notice boards are noisy and unindexed. SkillForge creates an organized directory of opportunities where students showcase proven skills and form inter-university teams.
          </p>
          <div className="pt-2 flex flex-wrap gap-4">
            <Link
              href="/"
              className="sf-button-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold"
            >
              Explore Projects Board <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/talent"
              className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold bg-[#16223e] hover:bg-[#1e2f54] text-slate-200 border border-[#24375b] transition-colors"
            >
              Browse Student Directory
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
