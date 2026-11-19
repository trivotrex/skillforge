'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { dataService } from '@/lib/supabaseClient';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { INITIAL_PROFILES } from '@/lib/initialData';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { SkillForgeLogo } from '@/components/ui/SkillForgeLogo';
import { ExploreMenuButton } from '@/components/menu/ExploreMenu';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { TierBadge } from '@/components/subscription/TierBadge';
import { useSubscription } from '@/hooks/useSubscription';
import {
  Compass,
  PlusCircle,
  Users,
  LogOut,
  ChevronDown,
  AlertTriangle,
  Sparkles,
  LayoutDashboard,
  MessageSquare,
} from 'lucide-react';

export function Navbar() {
  const pathname = usePathname();
  const { user, profile, isLoading, isConfigured, signOut, switchDemoUser, needsOnboarding } = useAuth();
  const { tier } = useSubscription();
  const { reduced } = useMotionPreference();
  const [personaOpen, setPersonaOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isHeaderHidden, setIsHeaderHidden] = useState(false);
  const [unreadDashboard, setUnreadDashboard] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

  useEffect(() => {
    if (!user) {
      setUnreadDashboard(0);
      setUnreadMessages(0);
      return;
    }

    const dashKey = `skillforge_last_seen_dashboard:${user.id}`;
    const msgKey = `skillforge_last_seen_messages:${user.id}`;

    if (pathname === '/dashboard') {
      try {
        window.localStorage.setItem(dashKey, String(Date.now()));
      } catch {}
      setUnreadDashboard(0);
    }
    if (pathname === '/messages') {
      try {
        window.localStorage.setItem(msgKey, String(Date.now()));
      } catch {}
      setUnreadMessages(0);
    }

    let active = true;
    const refreshUnread = async () => {
      try {
        const [incoming, submitted] = await Promise.all([
          dataService.getApplicationsForCreator(user.id),
          dataService.getUserApplications(user.id),
        ]);
        if (!active) return;

        const lastDashSeen = Number(window.localStorage.getItem(dashKey) || '0');
        const lastMsgSeen = Number(window.localStorage.getItem(msgKey) || '0');

        const pendingIncoming = incoming.filter((app) => {
          const ts = new Date(app.updated_at || app.created_at).getTime();
          return app.status === 'Pending' && ts > lastDashSeen;
        }).length;
        const decidedSubmitted = submitted.filter((app) => {
          const ts = new Date(app.updated_at || app.created_at).getTime();
          return (app.status === 'Shortlisted' || app.status === 'Accepted') && ts > lastDashSeen;
        }).length;

        if (pathname !== '/dashboard') {
          setUnreadDashboard(pendingIncoming + decidedSubmitted);
        }

        const activeThreads = [...incoming, ...submitted].filter(
          (app) => app.status === 'Shortlisted' || app.status === 'Accepted'
        );
        const uniqueThreadIds = Array.from(new Set(activeThreads.map((a) => a.id))).slice(0, 12);
        if (uniqueThreadIds.length > 0 && pathname !== '/messages') {
          const threadMessages = await Promise.all(
            uniqueThreadIds.map((id) => dataService.getApplicationMessages(id).catch(() => []))
          );
          if (!active) return;
          const unreadCount = threadMessages.reduce((total, msgs) => {
            const unseen = msgs.filter(
              (m) => m.sender_id !== user.id && new Date(m.created_at).getTime() > lastMsgSeen
            ).length;
            return total + unseen;
          }, 0);
          setUnreadMessages(unreadCount);
        }
      } catch {
        // Unread badges are best-effort.
      }
    };

    void refreshUnread();
    return () => {
      active = false;
    };
  }, [user, pathname]);

  React.useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty(
      '--navbar-offset',
      isHeaderHidden && !reduced ? '0px' : '56px'
    );
    return () => {
      root.style.setProperty('--navbar-offset', '56px');
    };
  }, [isHeaderHidden, reduced]);

  useEffect(() => {
    let frame = 0;
    let lastY = window.scrollY;
    const update = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      const delta = y - lastY;
      setIsScrolled(y > 48);

      const pinnedSection = document.getElementById('how-it-works');
      const pinnedRect = pinnedSection?.getBoundingClientRect();
      const inPinnedSection = Boolean(
        pinnedRect && pinnedRect.top <= 140 && pinnedRect.bottom > 80
      );

      if (reduced || y < 140 || inPinnedSection) {
        setIsHeaderHidden(false);
      } else if (delta > 4) {
        setIsHeaderHidden(true);
      } else if (delta < -2) {
        setIsHeaderHidden(false);
      }

      lastY = y;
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
  }, [reduced]);

  const isActive = (path: string) => pathname === path;
  const loginHref =
    pathname && !['/', '/login'].includes(pathname)
      ? `/login?redirect=${encodeURIComponent(pathname)}`
      : '/login';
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
        onFocusCapture={() => setIsHeaderHidden(false)}
        className={`sticky top-0 z-40 w-full border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-md ${
          reduced
            ? ''
            : 'transition-[background-color,box-shadow,border-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]'
        } ${isHeaderHidden && !reduced ? '-translate-y-full' : 'translate-y-0'} ${
          isScrolled ? 'shadow-[0_1px_2px_rgba(31,27,22,0.06)]' : ''
        }`}
      >
        <div
          className={`container mx-auto max-w-7xl flex items-center justify-between px-4 ${
            reduced ? '' : 'transition-[padding] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]'
          } ${isScrolled ? 'py-2' : 'py-2.5'}`}
        >
          {/* Logo & Campus Tag */}
          <div className="flex items-center gap-5">
            <Link href="/" className="flex items-center gap-2 group">
              <SkillForgeLogo size={28} />
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[var(--text-primary)] tracking-[-0.02em] text-base leading-tight">
                    Skill<span className="text-[var(--sf-action)]">Forge</span>
                  </span>
                  {currentUniv && (
                    <span className="hidden sm:inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider bg-[var(--sf-action)] text-white">
                      {currentUniv.short_name}
                    </span>
                  )}
                </div>
              </div>
            </Link>

            {/* Main Nav Links */}
            <nav className="hidden md:flex items-center gap-1 ml-2 text-sm font-medium text-[var(--text-secondary)]">
              <Link
                href="/opportunities"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                  isActive('/opportunities')
                    ? 'text-[var(--sf-action)] bg-[var(--sf-action)]/10 font-semibold'
                    : 'hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <Compass className="w-[18px] h-[18px]" />
                Opportunities
              </Link>

              <Link
                href="/talent"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                  isActive('/talent')
                    ? 'text-[var(--sf-action)] bg-[var(--sf-action)]/10 font-semibold'
                    : 'hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <Users className="w-[18px] h-[18px]" />
                Find Workmates
              </Link>

              <Link
                href="/dashboard"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                  isActive('/dashboard')
                    ? 'text-[var(--sf-action)] bg-[var(--sf-action)]/10 font-semibold'
                    : 'hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <LayoutDashboard className="w-[18px] h-[18px]" />
                <span>Dashboard</span>
                {unreadDashboard > 0 && (
                  <span className="ml-0.5 inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-[var(--sf-action)] px-1 text-[10px] font-bold tabular-nums text-white">
                    {unreadDashboard > 9 ? '9+' : unreadDashboard}
                  </span>
                )}
              </Link>

              {user && (
                <Link
                  href="/messages"
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                    isActive('/messages')
                      ? 'text-[var(--sf-action)] bg-[var(--sf-action)]/10 font-semibold'
                      : 'hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <MessageSquare className="w-[18px] h-[18px]" />
                  <span>Messages</span>
                  {unreadMessages > 0 && (
                    <span className="ml-0.5 inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-[var(--sf-action)] px-1 text-[10px] font-bold tabular-nums text-white">
                      {unreadMessages > 9 ? '9+' : unreadMessages}
                    </span>
                  )}
                </Link>
              )}

              <Link
                href="/pricing"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                  isActive('/pricing')
                    ? 'text-[var(--sf-action)] bg-[var(--sf-action)]/10 font-semibold'
                    : 'hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <Sparkles className="w-[18px] h-[18px]" />
                Pricing
              </Link>
            </nav>
          </div>

          {/* Right Action Tools & Auth */}
          <div className="flex items-center gap-3">
            <div className="hidden md:block">
              <ExploreMenuButton />
            </div>
            <div className="hidden md:block">
              <ThemeToggle />
            </div>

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
                        className={`w-full text-left px-3.5 py-2.5 flex flex-col hover:bg-[var(--bg-elevated)] transition-colors ${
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
                            <span key={st} className="text-[9px] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-slate-300">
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
                <Link
                  href="/pricing"
                  aria-label={`Current plan: ${tier}. Manage subscription`}
                  className="hidden sm:inline-flex rounded-full transition-transform active:scale-[0.97]"
                  title="Your SkillForge plan"
                >
                  <TierBadge tier={tier} showFree variant="pill" />
                </Link>
                {!profile ? (
                  <div
                    aria-hidden="true"
                    className="h-8 w-24 animate-pulse rounded-full bg-sf-raised"
                  />
                ) : (
                  <Link
                    href="/profile"
                    className="flex items-center gap-2 p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border border-sf-border bg-sf-inset hover:border-sf-border-strong hover:bg-sf-raised transition-[background-color,border-color] text-xs"
                  >
                    <div
                      className={`flex h-7 w-7 items-center justify-center rounded-lg border border-sf-border bg-sf-raised text-xs font-bold uppercase text-sf-action ${
                        tier === 'pro'
                          ? 'ring-2 ring-amber-400'
                          : tier === 'plus'
                            ? 'ring-1 ring-[#FF5E3A]/60'
                            : ''
                      }`}
                    >
                      {profile?.full_name?.charAt(0) || 'U'}
                    </div>
                    <div className="hidden lg:flex flex-col text-left">
                      <span className="font-semibold text-sf-foreground leading-tight">
                        {profile.full_name}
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
                  href={loginHref}
                  className="relative z-20 pointer-events-auto text-xs sm:text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-3 py-1.5 transition-colors"
                >
                  Log in
                </Link>
                <Link
                  href="/login?mode=signup"
                  className="relative z-20 pointer-events-auto sf-btn-primary h-9 text-xs"
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Sub-Navigation Bar */}
        <div className="md:hidden flex items-center justify-around border-t border-sf-border bg-sf-inset py-2 text-xs font-medium text-slate-400">
          <Link
            href="/opportunities"
            className={`flex flex-col items-center gap-1 ${
              isActive('/opportunities') ? 'text-sf-accent-soft font-bold' : 'hover:text-slate-200'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>Opportunities</span>
          </Link>
          <Link
            href="/talent"
            className={`flex flex-col items-center gap-1 ${
              isActive('/talent') ? 'text-sf-accent-soft font-bold' : 'hover:text-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Workmates</span>
          </Link>
          <Link
            href="/projects/create"
            className={`flex flex-col items-center gap-1 ${
              isActive('/projects/create') ? 'text-sf-accent-soft font-bold' : 'hover:text-slate-200'
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            <span>Post</span>
          </Link>
          <Link
            href="/dashboard"
            className={`relative flex flex-col items-center gap-1 ${
              isActive('/dashboard') ? 'text-sf-accent-soft font-bold' : 'hover:text-slate-200'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Dashboard</span>
            {unreadDashboard > 0 && (
              <span className="absolute -right-2 -top-1 inline-flex min-w-[15px] h-[15px] items-center justify-center rounded-full bg-[var(--sf-action)] px-1 text-[9px] font-bold tabular-nums text-white">
                {unreadDashboard > 9 ? '9+' : unreadDashboard}
              </span>
            )}
          </Link>
          {user && (
            <Link
              href="/messages"
              className={`relative flex flex-col items-center gap-1 ${
                isActive('/messages') ? 'text-sf-accent-soft font-bold' : 'hover:text-slate-200'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Messages</span>
              {unreadMessages > 0 && (
                <span className="absolute -right-2 -top-1 inline-flex min-w-[15px] h-[15px] items-center justify-center rounded-full bg-[var(--sf-action)] px-1 text-[9px] font-bold tabular-nums text-white">
                  {unreadMessages > 9 ? '9+' : unreadMessages}
                </span>
              )}
            </Link>
          )}
          <Link
            href="/pricing"
            className={`flex flex-col items-center gap-1 ${
              isActive('/pricing') ? 'text-sf-accent-soft font-bold' : 'hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Pricing</span>
          </Link>
          <ExploreMenuButton variant="mobile" />
          <ThemeToggle variant="mobile" />
        </div>
      </header>
    </>
  );
}
