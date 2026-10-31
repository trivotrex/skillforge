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

        <footer className="border-t border-[#1e2d4a] bg-[#0a1020] py-10 text-xs text-slate-400 mt-auto">
          <div className="container mx-auto px-4 max-w-6xl space-y-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-md shadow-blue-600/30">
                  <NextNIcon className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-extrabold text-white tracking-tight text-sm">SkillForge</span>
                  <span className="text-slate-400 ml-2 hidden sm:inline">
                    — Indonesian Campus Talent & Project Matching
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs">
                <Link href="/" className="hover:text-sky-400 transition-colors">
                  Projects Board
                </Link>
                <Link href="/talent" className="hover:text-sky-400 transition-colors">
                  Find Workmates
                </Link>
                <Link href="/projects/create" className="hover:text-sky-400 transition-colors">
                  Post Recruitment
                </Link>
                <Link href="/dashboard" className="hover:text-sky-400 transition-colors">
                  Dashboard
                </Link>
                <Link href="/messages" className="hover:text-sky-400 transition-colors">
                  Messages
                </Link>
                <Link href="/about" className="hover:text-sky-400 transition-colors">
                  About
                </Link>
                <Link href="/help" className="hover:text-sky-400 transition-colors">
                  Help & FAQs
                </Link>
                <Link href="/contact" className="hover:text-sky-400 transition-colors">
                  Contact Support
                </Link>
                <Link href="/privacy" className="hover:text-sky-400 transition-colors">
                  Privacy Policy
                </Link>
                <Link href="/terms" className="hover:text-sky-400 transition-colors">
                  Terms
                </Link>
                <Link href="/settings" className="hover:text-sky-400 transition-colors">
                  Settings
                </Link>
              </div>
            </div>
            <div className="border-t border-[#1e2d4a]/60 pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400">
              <p>&copy; {new Date().getFullYear()} SkillForge Campus Network. All rights reserved.</p>
              <a
                href="https://supabase.com"
                target="_blank"
                rel="noreferrer"
                className="hover:text-emerald-400 font-semibold text-emerald-400/90 transition-colors"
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
