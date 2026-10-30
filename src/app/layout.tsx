import React from 'react';
import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/Providers';
import Link from 'next/link';
import { NextNIcon } from '@/components/NextNIcon';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'SkillForge — Campus Skill-Matching & Project Recruitment',
  description:
    'Internal campus talent portal matching university students and organizations for student projects, UKM committees, and campus events.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-[#0a0f1d] text-slate-100 font-sans selection:bg-indigo-500/30 selection:text-indigo-200">
        <Providers>
          {children}
        </Providers>

        <footer className="border-t border-[#1e2d4a] bg-[#0a1020] py-8 text-xs text-slate-400 mt-auto">
          <div className="container mx-auto px-4 max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-sm shadow-indigo-500/20">
                <NextNIcon className="w-3.5 h-3.5" />
              </div>
              <span className="font-extrabold text-white tracking-tight">SkillForge</span>
              <span className="text-slate-400">
                — Campus Talent & Project Matching Platform
              </span>
            </div>
            <div className="flex items-center gap-6">
              <Link href="/" className="hover:text-white transition-colors">
                Bounty Board
              </Link>
              <Link href="/projects/create" className="hover:text-white transition-colors">
                Post Recruitment
              </Link>
              <Link href="/dashboard" className="hover:text-white transition-colors">
                Dashboard
              </Link>
              <a
                href="https://supabase.com"
                target="_blank"
                rel="noreferrer"
                className="hover:text-emerald-400 font-semibold text-emerald-500 transition-colors"
              >
                Powered by Supabase
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
