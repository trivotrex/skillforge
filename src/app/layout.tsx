import React from 'react';
import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { Navbar } from '@/components/Navbar';
import Link from 'next/link';
import { Sparkles } from 'lucide-react';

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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50/50 text-slate-900 font-sans">
        <AuthProvider>
          <React.Suspense fallback={<div className="h-16 bg-white border-b border-slate-200" />}>
            <Navbar />
          </React.Suspense>
          <main className="flex-1">{children}</main>
          <footer className="border-t border-slate-200 bg-white py-8 text-xs text-slate-600">
            <div className="container mx-auto px-4 max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <span className="font-extrabold text-slate-900">SkillForge</span>
                <span className="text-slate-600">
                  — Campus Project & Oprec Recruitment Platform
                </span>
              </div>
              <div className="flex items-center gap-6">
                <Link href="/" className="hover:text-slate-900">
                  Bounty Board
                </Link>
                <Link href="/projects/create" className="hover:text-slate-900">
                  Post Recruitment
                </Link>
                <Link href="/dashboard" className="hover:text-slate-900">
                  Dashboard
                </Link>
                <a
                  href="https://supabase.com"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-slate-900 font-semibold text-emerald-600"
                >
                  Powered by Supabase
                </a>
              </div>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
