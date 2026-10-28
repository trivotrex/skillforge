import React from 'react';
import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/Providers';
import Link from 'next/link';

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
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
                  <path d="M20 3v4" /><path d="M22 5h-4" /><path d="M4 17v2" /><path d="M5 18H3" />
                </svg>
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
