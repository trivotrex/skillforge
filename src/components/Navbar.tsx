'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { INITIAL_PROFILES } from '@/lib/initialData';
import {
  Compass,
  PlusCircle,
  LayoutDashboard,
  User,
  LogOut,
  ChevronDown,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';

export function Navbar() {
  const pathname = usePathname();
  const { user, profile, isConfigured, signOut, switchDemoUser, needsOnboarding } = useAuth();
  const [personaOpen, setPersonaOpen] = useState(false);

  const isActive = (path: string) => pathname === path;

  return (
    <>
      {/* Onboarding Alert Banner */}
      {needsOnboarding && (
        <div className="bg-amber-500 text-amber-950 px-4 py-2 text-xs sm:text-sm font-medium flex items-center justify-between shadow-inner">
          <div className="container mx-auto flex items-center justify-center gap-2 text-center">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-950" />
            <span>
              Your profile is incomplete! Add your Major and Skill Tags so project leaders can match with you.
            </span>
            <Link
              href="/onboarding"
              className="underline font-bold ml-2 hover:text-white transition-colors"
            >
              Complete Profile &rarr;
            </Link>
          </div>
        </div>
      )}

      {/* Main Navbar */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          {/* Logo & Campus Tag */}
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-sky-500 flex items-center justify-center text-white shadow-md shadow-indigo-100 group-hover:scale-105 transition-transform">
                <Sparkles className="w-5 h-5 fill-white/20" />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-slate-900 tracking-tight text-lg leading-tight">
                    Skill<span className="text-indigo-600">Forge</span>
                  </span>
                  <span className="hidden sm:inline-block text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200">
                    Campus Oprec
                  </span>
                </div>
                <span className="text-[11px] text-slate-600 hidden sm:block">
                  Skill-Matching & Recruitment Board
                </span>
              </div>
            </Link>

            {/* Main Nav Links */}
            <nav className="hidden md:flex items-center gap-1 ml-4 text-sm font-medium text-slate-600">
              <Link
                href="/"
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-colors ${
                  isActive('/')
                    ? 'text-indigo-600 bg-indigo-50 font-semibold'
                    : 'hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Compass className="w-4 h-4" />
                Bounty Board
              </Link>

              <Link
                href="/projects/create"
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-colors ${
                  isActive('/projects/create')
                    ? 'text-indigo-600 bg-indigo-50 font-semibold'
                    : 'hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <PlusCircle className="w-4 h-4" />
                Post Project
              </Link>

              <Link
                href="/dashboard"
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-colors ${
                  isActive('/dashboard')
                    ? 'text-indigo-600 bg-indigo-50 font-semibold'
                    : 'hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Link>
            </nav>
          </div>

          {/* Right Action Tools & Auth */}
          <div className="flex items-center gap-3">
            {/* Demo Sandbox Persona Switcher (when Supabase keys not set) */}
            {!isConfigured && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setPersonaOpen(!personaOpen)}
                  className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100 transition-colors"
                  title="Switch between test student accounts"
                >
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  <span className="hidden sm:inline">Demo Persona:</span>
                  <span className="font-bold">{profile?.full_name?.split(' ')[0] || 'Guest'}</span>
                  <ChevronDown className="w-3.5 h-3.5 ml-0.5 text-amber-700" />
                </button>

                {personaOpen && (
                  <div
                    className="absolute right-0 mt-2 w-72 rounded-xl bg-white border border-slate-200 shadow-xl py-2 z-50 text-xs"
                    onClick={() => setPersonaOpen(false)}
                  >
                    <div className="px-3 py-1.5 border-b border-slate-100 font-bold text-slate-700">
                      Switch Active Student Persona:
                    </div>
                    {INITIAL_PROFILES.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => switchDemoUser(p.id)}
                        className={`w-full text-left px-3 py-2 flex flex-col hover:bg-slate-50 transition-colors ${
                          profile?.id === p.id ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-700'
                        }`}
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-slate-900">{p.full_name}</span>
                          <span className="text-[10px] text-slate-600">{p.cohort_year}</span>
                        </div>
                        <span className="text-[11px] text-slate-600">{p.major}</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {p.skill_tags.slice(0, 3).map((st) => (
                            <span key={st} className="text-[9px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                              {st}
                            </span>
                          ))}
                        </div>
                      </button>
                    ))}
                    <div className="p-2 border-t border-slate-100 text-[10px] text-slate-600 bg-slate-50">
                      ℹ️ Connect Supabase via <code className="text-slate-800">.env.local</code> to enable persistent live database!
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Supabase status indicator */}
            {isConfigured && (
              <span className="hidden xl:inline-flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-200 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Supabase Live
              </span>
            )}

            {/* User Profile or Auth Button */}
            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/profile"
                  className="flex items-center gap-2 p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all text-xs"
                >
                  <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs uppercase">
                    {profile?.full_name?.charAt(0) || 'U'}
                  </div>
                  <div className="hidden lg:flex flex-col text-left">
                    <span className="font-semibold text-slate-900 leading-tight">
                      {profile?.full_name || 'My Profile'}
                    </span>
                    <span className="text-[10px] text-slate-600">
                      {profile?.major || 'Set Major'}
                    </span>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={() => signOut()}
                  className="p-2 rounded-lg text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="text-xs sm:text-sm font-semibold text-slate-700 hover:text-slate-950 px-3 py-1.5"
                >
                  Log In
                </Link>
                <Link
                  href="/login?mode=signup"
                  className="text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-1.5 rounded-lg shadow-sm shadow-indigo-200 transition-all"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Sub-Navigation Bar */}
        <div className="md:hidden flex items-center justify-around border-t border-slate-100 bg-white py-2 text-xs font-medium text-slate-600">
          <Link
            href="/"
            className={`flex flex-col items-center gap-1 ${
              isActive('/') ? 'text-indigo-600 font-bold' : ''
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>Feed</span>
          </Link>
          <Link
            href="/projects/create"
            className={`flex flex-col items-center gap-1 ${
              isActive('/projects/create') ? 'text-indigo-600 font-bold' : ''
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            <span>Post</span>
          </Link>
          <Link
            href="/dashboard"
            className={`flex flex-col items-center gap-1 ${
              isActive('/dashboard') ? 'text-indigo-600 font-bold' : ''
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Dashboard</span>
          </Link>
          <Link
            href="/profile"
            className={`flex flex-col items-center gap-1 ${
              isActive('/profile') ? 'text-indigo-600 font-bold' : ''
            }`}
          >
            <User className="w-4 h-4" />
            <span>Profile</span>
          </Link>
        </div>
      </header>
    </>
  );
}
