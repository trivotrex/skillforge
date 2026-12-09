'use client';

import Link from 'next/link';
import { Compass, Home, Users } from 'lucide-react';
import { SkillForgeLogo } from '@/components/ui/SkillForgeLogo';
import { useLanguage } from '@/context/LanguageContext';

export default function NotFound() {
  const { isId } = useLanguage();
  return (
    <div className="flex min-h-[calc(100dvh-10rem)] items-center justify-center bg-[var(--bg-canvas)] px-4 py-16">
      <div className="w-full max-w-lg rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center shadow-xl sm:p-10">
        <SkillForgeLogo size={44} className="mx-auto" />
        <p className="mt-5 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[var(--sf-action)]">
          {isId ? '404 · Halaman Tidak Ditemukan' : '404 · Page Not Found'}
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          {isId ? 'Rute kampus ini tidak ditemukan' : "This campus route doesn't exist"}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
          {isId
            ? 'Proyek, profil, atau halaman yang kamu cari mungkin telah dipindahkan, ditutup, atau dihapus.'
            : "The project, profile, or page you're looking for may have moved, closed, or been removed."}
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className="sf-btn-primary inline-flex items-center gap-2 text-xs">
            <Home className="h-4 w-4" aria-hidden="true" />
            {isId ? 'Kembali ke Beranda' : 'Back to Home'}
          </Link>
          <Link href="/opportunities" className="sf-btn-secondary inline-flex items-center gap-2 text-xs">
            <Compass className="h-4 w-4" aria-hidden="true" />
            {isId ? 'Jelajahi Peluang' : 'Browse Opportunities'}
          </Link>
          <Link href="/talent" className="sf-btn-secondary inline-flex items-center gap-2 text-xs">
            <Users className="h-4 w-4" aria-hidden="true" />
            {isId ? 'Jelajahi Talenta' : 'Explore Talent'}
          </Link>
        </div>
      </div>
    </div>
  );
}
