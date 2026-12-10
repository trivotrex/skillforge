'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Lock } from 'lucide-react';
import { SkillForgeLogo } from '@/components/ui/SkillForgeLogo';
import { useLanguage } from '@/context/LanguageContext';

export default function LockedPage() {
  const { isId } = useLanguage();
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-sf-canvas px-4 py-16 text-sf-foreground">
      <div className="w-full max-w-lg rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-7 text-center shadow-2xl sm:p-10">
        <div className="mx-auto flex w-fit items-center justify-center">
          <SkillForgeLogo size={32} withWordmark wordmarkClassName="text-xl" />
        </div>

        <div className="mx-auto mt-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--sf-action)]">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>

        <p className="mt-4 text-xs font-medium text-[var(--text-muted)]">
          {isId ? 'Beta privat · segera hadir' : 'Private beta · launching soon'}
        </p>

        <h1 className="mt-3 text-balance text-2xl font-medium tracking-tight text-[var(--text-primary)] sm:text-3xl">
          {isId ? 'SkillForge saat ini terkunci' : 'SkillForge is currently locked'}
        </h1>
        <p className="mt-2.5 text-pretty text-sm leading-relaxed text-[var(--text-secondary)]">
          {isId
            ? 'Platform kampus langsung sedang dalam beta privat. Ingin menjelajahi cara kerja SkillForge sekarang? Jalankan demo sandbox interaktif kami dengan contoh proyek mahasiswa dan profil talenta.'
            : 'The live campus platform is in private beta. Want to explore how SkillForge works right now? Launch our interactive sandbox demo with pre-seeded student projects and talent profiles.'}
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/sandbox"
            className="sf-btn-primary inline-flex h-11 items-center justify-center gap-2 rounded-xl px-6 text-xs font-bold"
          >
            {isId ? 'Buka Demo Interaktif (/sandbox)' : 'Open Interactive Demo (/sandbox)'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <p className="mt-6 text-[11px] text-[var(--text-muted)]">
          {isId ? 'Pertanyaan atau akses awal?' : 'Questions or early access?'}{' '}
          <a
            href="mailto:na.bonafena@gmail.com"
            className="font-semibold text-[var(--sf-action)] hover:underline"
          >
            na.bonafena@gmail.com
          </a>
        </p>
      </div>
    </main>
  );
}
