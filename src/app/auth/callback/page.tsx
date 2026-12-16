'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import type { Session } from '@supabase/supabase-js';
import { Loader2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { supabase, dataService } from '@/lib/supabaseClient';
import { verifyCampusAccountEmail } from '@/lib/universities';
import { consumeOAuthHandshake, sanitizeAppRedirect } from '@/lib/authRedirect';
import { SkillForgeLogo } from '@/components/ui/SkillForgeLogo';
import { HairlineCard } from '@/components/ui/hairline-primitives';
import { useLanguage } from '@/context/LanguageContext';

async function resolveCallbackSession(code: string | null): Promise<Session | null> {
  const initial = await supabase.auth.getSession();
  if (initial.data.session) return initial.data.session;

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.session) {
      return data.session;
    }
    // detectSessionInUrl may have already consumed the code concurrently.
    const retry = await supabase.auth.getSession();
    if (retry.data.session) return retry.data.session;
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (session: Session | null) => {
      if (settled) return;
      settled = true;
      subscription.unsubscribe();
      window.clearTimeout(timer);
      resolve(session);
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) finish(session);
    });

    const timer = window.setTimeout(async () => {
      const latest = await supabase.auth.getSession();
      finish(latest.data.session ?? null);
    }, 2500);
  });
}

function OAuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isId } = useLanguage();
  const isIdRef = useRef(isId);
  useEffect(() => {
    isIdRef.current = isId;
  }, [isId]);
  const [statusKey, setStatusKey] = useState<'verifying' | 'checking' | 'rejected' | 'preparing'>('verifying');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const statusMessage =
    statusKey === 'checking'
      ? isId
        ? 'Memeriksa kelayakan domain universitas...'
        : 'Checking university domain eligibility...'
      : statusKey === 'rejected'
        ? isId
          ? 'Akun non-universitas terdeteksi. Mengeluarkan sesi...'
          : 'Non-university account detected. Signing out...'
        : statusKey === 'preparing'
          ? isId
            ? 'Menyiapkan ruang kerja kampusmu...'
            : 'Preparing your campus workspace...'
          : isId
            ? 'Memverifikasi akun Google universitasmu...'
            : 'Verifying your university Google account...';

  useEffect(() => {
    let active = true;

    async function completeOAuth() {
      const oauthError = searchParams.get('error_description') || searchParams.get('error');
      if (oauthError) {
        if (!active) return;
        setErrorMessage(oauthError);
        router.replace(`/login?error=oauth_failed&message=${encodeURIComponent(oauthError)}`);
        return;
      }

      const code = searchParams.get('code');
      const handshake = consumeOAuthHandshake(
        searchParams.get('next'),
        searchParams.get('redirect')
      );

      // Block tampered external/disallowed redirect parameters on the callback URL
      if (handshake.tamperedRedirectDetected) {
        if (!active) return;
        const msg = isIdRef.current
          ? 'Permintaan pengalihan login tidak valid dan telah diblokir demi keamanan akunmu.'
          : 'Invalid sign-in redirect detected and blocked to protect your account.';
        setErrorMessage(msg);
        router.replace(`/login?error=oauth_state_mismatch&message=${encodeURIComponent(msg)}`);
        return;
      }

      const nextPath = sanitizeAppRedirect(handshake.nextPath, '/dashboard');
      const session = await resolveCallbackSession(code);

      if (!active) return;
      if (!session?.user) {
        setErrorMessage(
          isIdRef.current
            ? 'Gagal membangun sesi login Google kamu.'
            : 'Could not establish your Google login session.'
        );
        router.replace('/login?error=oauth_failed');
        return;
      }

      setStatusKey('checking');
      const verification = await verifyCampusAccountEmail(session.user.email);
      if (!active) return;

      if (!verification.allowed) {
        setStatusKey('rejected');
        try {
          await fetch('/api/auth/reject-oauth', {
            method: 'POST',
            headers: { Authorization: `Bearer ${session.access_token}` },
          });
        } catch {
          // Best-effort server cleanup.
        }
        await supabase.auth.signOut();
        const rejectedEmail = encodeURIComponent(session.user.email || '');
        const reason = encodeURIComponent(
          verification.error ||
            (isIdRef.current
              ? 'Hanya akun Google universitas yang diizinkan di SkillForge.'
              : 'Only university Google accounts are permitted on SkillForge.')
        );
        router.replace(`/login?error=campus_only&rejected_email=${rejectedEmail}&message=${reason}`);
        return;
      }

      setStatusKey('preparing');
      const existingProfile = await dataService.getProfile(session.user.id);
      if (!active) return;

      const isComplete = Boolean(
        verification.isAdmin ||
          (existingProfile &&
            existingProfile.full_name &&
            existingProfile.university_id &&
            existingProfile.skill_tags &&
            existingProfile.skill_tags.length > 0)
      );

      if (isComplete) {
        router.replace(nextPath);
      } else {
        const onboardingUrl =
          nextPath !== '/dashboard'
            ? `/onboarding?source=google&next=${encodeURIComponent(nextPath)}`
            : '/onboarding?source=google';
        router.replace(onboardingUrl);
      }
    }

    void completeOAuth();
    return () => {
      active = false;
    };
  }, [router, searchParams]);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[var(--bg-canvas)] px-4 py-12">
      <div className="w-full max-w-md">
        <HairlineCard innerClassName="p-8 text-center space-y-5">
          <SkillForgeLogo size={44} className="mx-auto" />
          <div className="space-y-2">
            <h1 className="text-2xl font-medium tracking-tight text-[var(--text-primary)]">
              {errorMessage
                ? isId
                  ? 'Verifikasi tidak dapat diselesaikan'
                  : 'Verification could not complete'
                : isId
                  ? 'Verifikasi akun kampus'
                  : 'Campus account verification'}
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              {errorMessage || statusMessage}
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-3 text-xs font-medium text-[var(--text-secondary)]">
            {errorMessage ? (
              <>
                <ShieldAlert className="h-4 w-4 text-[var(--sf-maroon)]" aria-hidden="true" />
                <span>{isId ? 'Mengalihkan kembali ke halaman masuk' : 'Redirecting back to sign in'}</span>
              </>
            ) : (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-[var(--sf-action)]" aria-hidden="true" />
                <span>{isId ? 'Menerapkan akses khusus universitas' : 'Enforcing university-only access'}</span>
                <ShieldCheck className="h-4 w-4 text-[var(--sf-emerald)]" aria-hidden="true" />
              </>
            )}
          </div>

          {errorMessage && (
            <Link href="/login" className="sf-btn-secondary w-full text-xs">
              {isId ? 'Kembali ke halaman masuk' : 'Return to sign in'}
            </Link>
          )}
        </HairlineCard>
      </div>
    </div>
  );
}

function CallbackFallback() {
  const { isId } = useLanguage();
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[var(--bg-canvas)] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center space-y-4">
        <SkillForgeLogo size={44} className="mx-auto" />
        <p className="text-sm text-[var(--text-secondary)]">
          {isId ? 'Memverifikasi akun Google universitasmu...' : 'Verifying your university Google account...'}
        </p>
      </div>
    </div>
  );
}

export default function OAuthCallbackPage() {
  return (
    <Suspense fallback={<CallbackFallback />}>
      <OAuthCallbackContent />
    </Suspense>
  );
}
