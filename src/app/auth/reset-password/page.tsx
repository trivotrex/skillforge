'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Lock } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { SkillForgeLogo } from '@/components/ui/SkillForgeLogo';
import { HairlineCard } from '@/components/ui/hairline-primitives';
import { useToast } from '@/components/ui/ToastProvider';
import { useLanguage } from '@/context/LanguageContext';

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { notify } = useToast();
  const { isId } = useLanguage();
  const isIdRef = useRef(isId);
  useEffect(() => {
    isIdRef.current = isId;
  }, [isId]);

  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;

    async function resolveSession() {
      if (!isSupabaseConfigured()) {
        if (active) {
          setError(
            isIdRef.current
              ? 'Atur ulang kata sandi memerlukan konfigurasi Supabase aktif.'
              : 'Password reset requires live Supabase configuration.'
          );
          setIsCheckingSession(false);
        }
        return;
      }

      const code = searchParams.get('code');
      if (code) {
        const { data, error: exchangeErr } = await supabase.auth.exchangeCodeForSession(code);
        if (!active) return;
        if (!exchangeErr && data.session) {
          setHasRecoverySession(true);
          setIsCheckingSession(false);
          return;
        }
      }

      const { data: current } = await supabase.auth.getSession();
      if (!active) return;
      if (current.session) {
        setHasRecoverySession(true);
        setIsCheckingSession(false);
        return;
      }

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event, session) => {
        if (!active) return;
        if (event === 'PASSWORD_RECOVERY' || Boolean(session)) {
          setHasRecoverySession(true);
          setIsCheckingSession(false);
        }
      });

      window.setTimeout(() => {
        if (!active) return;
        setIsCheckingSession(false);
      }, 1500);

      return () => {
        subscription.unsubscribe();
      };
    }

    void resolveSession();
    return () => {
      active = false;
    };
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 6) {
      setError(
        isId
          ? 'Kata sandi minimal 6 karakter.'
          : 'Password must be at least 6 characters long.'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(isId ? 'Kata sandi tidak cocok.' : 'Passwords do not match.');
      return;
    }

    try {
      setIsSubmitting(true);
      const { error: updateErr } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updateErr) throw updateErr;

      setSuccess(true);
      notify({
        title: isId ? 'Kata sandi diperbarui' : 'Password updated',
        description: isId
          ? 'Kamu sekarang dapat melanjutkan dengan kata sandi barumu.'
          : 'You can now continue with your new password.',
        tone: 'success',
      });
      window.setTimeout(() => {
        router.replace('/dashboard');
      }, 1000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isId
            ? 'Gagal memperbarui kata sandi.'
            : 'Could not update password.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[var(--bg-canvas)] px-4 py-12">
      <div className="w-full max-w-md">
        <HairlineCard innerClassName="p-6 sm:p-8 space-y-6">
          <div className="space-y-2 text-center">
            <SkillForgeLogo size={44} className="mx-auto" />
            <h1 className="text-2xl font-medium tracking-tight text-[var(--text-primary)]">
              {isId ? 'Buat kata sandi baru' : 'Set a new password'}
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              {isId
                ? 'Pilih kata sandi yang kuat (minimal 6 karakter) untuk akun SkillForge kamu.'
                : 'Choose a strong password (at least 6 characters) for your SkillForge account.'}
            </p>
          </div>

          {isCheckingSession ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-4 text-xs text-[var(--text-secondary)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--sf-action)]" aria-hidden="true" />
              <span>{isId ? 'Memverifikasi tautan pemulihan...' : 'Verifying recovery link...'}</span>
            </div>
          ) : success ? (
            <div className="space-y-4 text-center">
              <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5 text-xs font-medium text-[var(--sf-emerald-soft)]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {isId
                    ? 'Kata sandi diperbarui! Mengalihkan ke dasbormu...'
                    : 'Password updated! Redirecting to your dashboard...'}
                </span>
              </div>
              <Link href="/dashboard" className="sf-btn-primary w-full text-xs">
                {isId ? 'Buka Dasbor' : 'Go to Dashboard'}
              </Link>
            </div>
          ) : !hasRecoverySession ? (
            <div className="space-y-4">
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3.5 text-xs text-[var(--sf-maroon)]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {error ||
                    (isId
                      ? 'Tautan pemulihan kata sandi ini tidak valid atau sudah kedaluwarsa. Minta tautan baru dari halaman masuk.'
                      : 'This password recovery link is invalid or has expired. Request a new reset link from the sign in page.')}
                </span>
              </div>
              <Link href="/login" className="sf-btn-secondary w-full text-xs">
                {isId ? 'Kembali ke Halaman Masuk' : 'Back to Sign In'}
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-[var(--sf-maroon)]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  {isId ? 'Kata Sandi Baru' : 'New Password'}
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" aria-hidden="true" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={isId ? 'Minimal 6 karakter' : 'At least 6 characters'}
                    className="w-full rounded-xl border border-[var(--sf-field-border)] bg-[var(--bg-inset)] py-2.5 pl-10 pr-10 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/25"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword
                        ? isId
                          ? 'Sembunyikan kata sandi'
                          : 'Hide password'
                        : isId
                          ? 'Tampilkan kata sandi'
                          : 'Show password'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  {isId ? 'Konfirmasi Kata Sandi Baru' : 'Confirm New Password'}
                </label>
                <div className="relative">
                  <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" aria-hidden="true" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={isId ? 'Masukkan ulang kata sandimu' : 'Re-enter your password'}
                    className="w-full rounded-xl border border-[var(--sf-field-border)] bg-[var(--bg-inset)] py-2.5 pl-10 pr-3.5 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/25"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="sf-btn-primary w-full cursor-pointer py-3 text-xs sm:text-sm"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    {isId ? 'Memperbarui kata sandi...' : 'Updating password...'}
                  </>
                ) : (
                  <>
                    {isId ? 'Simpan Kata Sandi Baru' : 'Save New Password'}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          )}
        </HairlineCard>
      </div>
    </div>
  );
}

function ResetPasswordFallback() {
  const { isId } = useLanguage();
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[var(--bg-canvas)] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
        <p className="text-sm text-[var(--text-secondary)]">
          {isId ? 'Memuat atur ulang kata sandi...' : 'Loading password reset...'}
        </p>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<ResetPasswordFallback />}>
      <ResetPasswordContent />
    </Suspense>
  );
}
