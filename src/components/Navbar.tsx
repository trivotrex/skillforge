'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { INITIAL_PROFILES } from '@/lib/initialData';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { SkillForgeLogo } from '@/components/ui/SkillForgeLogo';
import {
  Compass,
  PlusCircle,
  LayoutDashboard,
  Users,
  LogOut,
  ChevronDown,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';

export function Navbar() {
  const pathname = usePathname();
  const { user, profile, isLoading, isLoadingProfile, isConfigured, signOut, switchDemoUser, needsOnboarding } = useAuth();
  const { reduced } = useMotionPreference();
  const [personaOpen, setPersonaOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const delta = y - lastScrollY.current;
      setIsScrolled(y > 48);
      if (reduced) {
        setIsHidden(false);
      } else if (delta > 12 && y > 320 && !personaOpen) {
        setIsHidden(true);
      } else if (delta < -4) {
        setIsHidden(false);
      }
      lastScrollY.current = y;
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    update();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [reduced, personaOpen]);

  const isActive = (path: string) => pathname === path;
  const currentUniv = profile?.university || (profile?.university_id ? PRESEEDED_UNIVERSITIES.find((u) => u.id === profile.university_id) : undefined);

  return (
    <>
      {/* Onboarding Alert Banner */}
      {!isLoading && needsOnboarding && (
        <div className="bg-amber-500/20 text-amber-300 border-b border-amber-500/30 px-4 py-2 text-xs sm:text-sm font-medium flex items-center justify-between backdrop-blur-sm">
          <div className="container mx-auto flex items-center justify-center gap-2 text-center">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
            <span>
              Your student profile is incomplete! Set your Major and Skill Tags so project leaders can match with you.
            </span>
            <Link
              href="/onboarding"
              className="underline font-bold ml-2 text-amber-200 hover:text-white transition-colors"
            >
              Complete Profile &rarr;
            </Link>
          </div>
        </div>
      )}

      {/* Main Navbar */}
      <header
        onFocusCapture={() => setIsHidden(false)}
        className={`sticky top-0 z-40 w-full border-b ${
          reduced ? '' : 'transition-[transform,background-color,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
        } ${isHidden && !reduced ? '-translate-y-full' : 'translate-y-0'} ${
          isScrolled
            ? 'border-slate-800/70 bg-slate-950/85 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.65)] backdrop-blur-xl'
            : 'border-sf-border bg-sf-rail/95 backdrop-blur-md'
        }`}
      >
        <div
          className={`container mx-auto flex items-center justify-between px-4 ${
            reduced ? '' : 'transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
          } ${isScrolled ? 'py-2.5' : 'py-4'}`}
        >
          {/* Logo & Campus Tag */}
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5 group">
              <SkillForgeLogo size={32} />
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-white tracking-[-0.02em] text-lg leading-tight">
                    Skill<span className="text-amber-400">Forge</span>
                  </span>
                  {currentUniv ? (
                    <span className="hidden sm:inline-block text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider bg-sf-action-subtle/80 text-blue-300 border border-blue-700/50">
                      {currentUniv.short_name}
                    </span>
                  ) : (
                    <span className="hidden sm:inline-block text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider bg-slate-800 text-slate-300 border border-slate-700">
                      Campus Network
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-slate-400 hidden sm:block">
                  Campus Skill-Matching & Workmates
                </span>
              </div>
            </Link>

            {/* Main Nav Links */}
            <nav className="hidden md:flex items-center gap-1 ml-4 text-sm font-medium text-slate-300">
              <Link
                href="/"
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all ${
                  isActive('/')
                    ? 'text-sf-accent bg-sky-950/60 font-semibold border border-sky-800/40 shadow-sm'
                    : 'hover:text-white hover:bg-[#131f3b]'
                }`}
              >
                <Compass className="w-4 h-4" />
                Projects Board
              </Link>

              <Link
                href="/talent"
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all ${
                  isActive('/talent')
                    ? 'text-sf-accent bg-sky-950/60 font-semibold border border-sky-800/40 shadow-sm'
                    : 'hover:text-white hover:bg-[#131f3b]'
                }`}
              >
                <Users className="w-4 h-4" />
                Find Workmates
              </Link>

              <Link
                href="/projects/create"
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all ${
                  isActive('/projects/create')
                    ? 'text-sf-accent bg-sky-950/60 font-semibold border border-sky-800/40 shadow-sm'
                    : 'hover:text-white hover:bg-[#131f3b]'
                }`}
              >
                <PlusCircle className="w-4 h-4" />
                Post Project
              </Link>

              <Link
                href="/dashboard"
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all ${
                  isActive('/dashboard')
                    ? 'text-sf-accent bg-sky-950/60 font-semibold border border-sky-800/40 shadow-sm'
                    : 'hover:text-white hover:bg-[#131f3b]'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Link>
            </nav>
          </div>

          {/* Right Action Tools & Auth */}
          <div className="flex items-center gap-3">
            {/* Demo Sandbox Persona Switcher */}
            {!isConfigured && profile && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setPersonaOpen(!personaOpen)}
                  className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-xl bg-amber-950/40 text-amber-300 border border-amber-700/50 hover:bg-amber-900/40 transition-colors"
                  title="Switch between test student accounts across universities"
                >
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span className="hidden sm:inline">Demo Campus:</span>
                  <span className="font-bold">
                    {profile.university?.short_name || 'Campus'} ({profile.full_name.split(' ')[0] || 'Member'})
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 ml-0.5 text-amber-400" />
                </button>

                {personaOpen && (
                  <div
                    className="absolute right-0 mt-2 w-72 rounded-2xl bg-sf-surface border border-sf-border shadow-2xl py-2 z-50 text-xs"
                    onClick={() => setPersonaOpen(false)}
                  >
                    <div className="px-3.5 py-2 border-b border-sf-border font-bold text-slate-300">
                      Switch Student Persona & College:
                    </div>
                    {INITIAL_PROFILES.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => switchDemoUser(p.id)}
                        className={`w-full text-left px-3.5 py-2.5 flex flex-col hover:bg-[#182645] transition-colors ${
                          profile?.id === p.id ? 'bg-sky-950/60 text-sf-accent-soft font-semibold border-l-2 border-sky-400' : 'text-slate-300'
                        }`}
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-white">{p.full_name}</span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sf-action-subtle text-blue-300 border border-blue-800">
                            {p.university?.short_name || 'Campus'}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400">{p.college_email}</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {p.skill_tags.slice(0, 3).map((st) => (
                            <span key={st} className="text-[9px] px-1.5 py-0.5 rounded bg-[#1e293b] text-slate-300">
                              {st}
                            </span>
                          ))}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* User Profile or Auth Button */}
            {user ? (
              <div className="flex items-center gap-2">
                {!profile && isLoadingProfile ? (
                  <div
                    aria-hidden="true"
                    className="flex items-center gap-2 rounded-xl border border-sf-border bg-sf-inset p-1.5 sm:px-2.5 sm:py-1.5"
                  >
                    <span className="h-7 w-7 animate-pulse rounded-lg bg-[#1b2947]" />
                    <span className="hidden lg:flex flex-col gap-1.5">
                      <span className="h-2.5 w-24 animate-pulse rounded-full bg-[#1b2947]" />
                      <span className="h-2 w-14 animate-pulse rounded-full bg-[#16223e]" />
                    </span>
                  </div>
                ) : (
                  <Link
                    href="/profile"
                    className="flex items-center gap-2 p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border border-sf-border bg-sf-inset hover:border-slate-600 hover:bg-[#14203d] transition-all text-xs"
                  >
                    <div className="w-7 h-7 rounded-lg bg-sky-950 border border-sky-700/60 text-sf-accent-soft flex items-center justify-center font-bold text-xs uppercase shadow-xs">
                      {profile?.full_name?.charAt(0) || 'U'}
                    </div>
                    <div className="hidden lg:flex flex-col text-left">
                      <span className="font-semibold text-white leading-tight">
                        {profile?.full_name || 'My Profile'}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {currentUniv?.short_name || 'Verified Student'}
                      </span>
                    </div>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => signOut()}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="text-xs sm:text-sm font-semibold text-slate-300 hover:text-white px-3 py-1.5 transition-colors"
                >
                  Log In
                </Link>
                <Link
                  href="/login?mode=signup"
                  className="text-xs sm:text-sm font-bold bg-sf-action hover:bg-sf-action-hover text-white px-3.5 py-1.5 rounded-xl shadow-md shadow-blue-600/30 transition-all"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Sub-Navigation Bar */}
        <div className="md:hidden flex items-center justify-around border-t border-sf-border bg-sf-inset py-2 text-xs font-medium text-slate-400">
          <Link
            href="/"
            className={`flex flex-col items-center gap-1 ${
              isActive('/') ? 'text-sf-accent font-bold' : 'hover:text-slate-200'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>Projects</span>
          </Link>
          <Link
            href="/talent"
            className={`flex flex-col items-center gap-1 ${
              isActive('/talent') ? 'text-sf-accent font-bold' : 'hover:text-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Workmates</span>
          </Link>
          <Link
            href="/projects/create"
            className={`flex flex-col items-center gap-1 ${
              isActive('/projects/create') ? 'text-sf-accent font-bold' : 'hover:text-slate-200'
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            <span>Post</span>
          </Link>
          <Link
            href="/dashboard"
            className={`flex flex-col items-center gap-1 ${
              isActive('/dashboard') ? 'text-sf-accent font-bold' : 'hover:text-slate-200'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Dashboard</span>
          </Link>
        </div>
      </header>
    </>
  );
}
