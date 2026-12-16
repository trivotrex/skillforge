'use client';

import React, { useState, useMemo, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { INITIAL_PROFILES } from '@/lib/initialData';
import { SkillForgeLogo } from '@/components/ui/SkillForgeLogo';
import { HairlineCard } from '@/components/ui/hairline-primitives';
import { PRESEEDED_UNIVERSITIES, resolveUniversityByEmail } from '@/lib/universities';
import { isAdminEmail } from '@/lib/admin';
import { sanitizeAppRedirect } from '@/lib/authRedirect';
import {
  SlidersHorizontal,
  Lock,
  Mail,
  User,
  ArrowRight,
  AlertCircle,
  Building2,
  CheckCircle2,
  KeyRound,
  ShieldCheck,
  Eye,
  EyeOff,
  Loader2,
} from 'lucide-react';

function GoogleMark({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'signin';
  const redirectParam = searchParams.get('redirect');
  const targetPath = sanitizeAppRedirect(redirectParam, '/dashboard');

  const {
    user,
    oauthError,
    clearOAuthError,
    signIn,
    signInWithGoogle,
    signUp,
    sendOtp,
    verifyOtp,
    resetPasswordForEmail,
    isConfigured,
    switchDemoUser,
  } = useAuth();
  const { isId } = useLanguage();
  const redirectingRef = useRef(false);

  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [authMethod, setAuthMethod] = useState<'otp' | 'password'>('password');
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [otpToken, setOtpToken] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Surface OAuth rejection messages redirected from /auth/callback or AuthContext
  useEffect(() => {
    const queryError = searchParams.get('error');
    const queryMsg = searchParams.get('message');
    const rejectedEmail = searchParams.get('rejected_email');

    if (queryError === 'campus_only') {
      const prefix = rejectedEmail
        ? isId
          ? `Akun Google "${rejectedEmail}" bukan email universitas terverifikasi. `
          : `Google account "${rejectedEmail}" is not a verified university email. `
        : '';
      setError(
        queryMsg ||
          (isId
            ? `${prefix}Login Google SkillForge hanya mengizinkan akun universitas (mis. .ac.id, .edu, atau domain kampus terdaftar).`
            : `${prefix}SkillForge Google Login only allows university accounts (e.g. .ac.id, .edu, or recognized campus domains).`)
      );
      return;
    }

    if (queryError === 'oauth_state_mismatch') {
      setError(
        queryMsg ||
          (isId
            ? 'Sesi keamanan OAuth tidak valid atau telah kedaluwarsa. Mulai ulang login Google dari halaman ini.'
            : 'OAuth security verification failed or expired. Please restart Google sign-in from this page.')
      );
      return;
    }

    if (queryError === 'oauth_failed') {
      setError(
        queryMsg ||
          (isId
            ? 'Proses masuk Google belum selesai. Pilih akun Google universitasmu dan coba lagi.'
            : 'Google sign-in did not complete. Please select your university Google account and try again.')
      );
      return;
    }

    if (oauthError) {
      setError(oauthError);
      clearOAuthError();
    }
  }, [searchParams, oauthError, clearOAuthError, isId]);

  // Auto-detect university tenant from email domain
  const detectedUniv = useMemo(() => {
    return resolveUniversityByEmail(email);
  }, [email]);
  const isAdminLoginEmail = useMemo(() => isAdminEmail(email), [email]);

  const completeAuthRedirect = () => {
    if (redirectingRef.current) return;
    redirectingRef.current = true;
    router.refresh();
    router.replace(targetPath);
    window.setTimeout(() => {
      if (window.location.pathname.startsWith('/login')) {
        window.location.assign(targetPath);
      }
    }, 300);
  };

  useEffect(() => {
    if (!user || mode !== 'signin' || redirectingRef.current) return;
    redirectingRef.current = true;
    router.refresh();
    router.replace(targetPath);
    const fallback = window.setTimeout(() => {
      if (window.location.pathname.startsWith('/login')) {
        window.location.assign(targetPath);
      }
    }, 300);
    return () => window.clearTimeout(fallback);
  }, [user, mode, router, targetPath]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setSuccessMsg(null);
    setIsGoogleLoading(true);
    try {
      const res = await signInWithGoogle(targetPath);
      if (!res.success) {
        setError(
          res.error ||
            (isId ? 'Gagal memulai login Google universitas.' : 'Could not start Google university login.')
        );
        setIsGoogleLoading(false);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : isId
            ? 'Gagal memulai login Google universitas.'
            : 'Could not start Google university login.';
      setError(msg);
      setIsGoogleLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    try {
      const res = await sendOtp(email.trim());
      if (!res.success) {
        setError(
          res.error ||
            (isId ? 'Gagal mengirim kode OTP. Periksa alamat emailmu.' : 'Failed to send OTP code. Please check your email.')
        );
        setIsLoading(false);
        return;
      }
      setIsOtpSent(true);
      setSuccessMsg(
        isId
          ? `Kode verifikasi telah dikirim ke ${email}. Periksa kotak masukmu.`
          : `A verification code has been dispatched to ${email}. Check your inbox.`
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : isId ? 'Gagal mengirim OTP' : 'Error sending OTP'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await verifyOtp(email.trim(), otpToken.trim());
      if (!res.success) {
        setError(
          res.error ||
            (isId
              ? 'Kode OTP tidak valid atau kedaluwarsa. Periksa kode atau coba lagi.'
              : 'Invalid or expired OTP code. Please check your code or retry.')
        );
        setIsLoading(false);
        return;
      }
      const p = res.profile;
      const isComplete = Boolean(
        p &&
        p.full_name &&
        p.university_id &&
        p.skill_tags &&
        p.skill_tags.length > 0
      );
      if (isComplete) {
        if (mode === 'signin') {
          completeAuthRedirect();
        } else {
          router.push('/dashboard');
        }
      } else {
        router.push('/onboarding');
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : isId ? 'Kesalahan verifikasi' : 'Verification error'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const submittedEmail = String(formData.get('email') ?? email).trim();
    const submittedPassword = String(formData.get('password') ?? password);
    const submittedConfirmPassword = String(formData.get('confirmPassword') ?? confirmPassword);
    const submittedFullName = String(formData.get('fullName') ?? fullName).trim();

    try {
      if (mode === 'signup') {
        if (submittedPassword.length < 6) {
          setError(
            isId ? 'Kata sandi minimal 6 karakter.' : 'Password must be at least 6 characters.'
          );
          setIsLoading(false);
          return;
        }
        if (submittedPassword !== submittedConfirmPassword) {
          setError(isId ? 'Kata sandi tidak cocok.' : 'Passwords do not match.');
          setIsLoading(false);
          return;
        }
        const res = await signUp(submittedEmail, submittedPassword, submittedFullName);
        if (!res.success) {
          setError(res.error || (isId ? 'Gagal mendaftar' : 'Failed to sign up'));
          setIsLoading(false);
          return;
        }
        if (res.requiresVerification) {
          setIsOtpSent(true);
          setSuccessMsg(
            res.message ||
              (isId
                ? `Akun terdaftar. Kami telah mengirim kode verifikasi 6 digit ke ${submittedEmail}. Periksa kotak masuk atau folder spam.`
                : `Account registered. We've sent a 6-digit verification code to ${submittedEmail}. Check your inbox or spam folder.`)
          );
          setIsLoading(false);
          return;
        }
        router.push('/onboarding');
      } else {
        const res = await signIn(submittedEmail, submittedPassword);
        if (!res.success) {
          let errMsg = res.error || (isId ? 'Gagal masuk' : 'Failed to sign in');
          if (errMsg.toLowerCase().includes('invalid login credentials')) {
            errMsg = isId
              ? 'Email atau kata sandi salah. Jika kamu baru mendaftar, verifikasi kode emailmu terlebih dahulu, atau gunakan tab Kode Email (OTP).'
              : 'Invalid email or password. If you just signed up, please verify your email code first, or use the Email Code (OTP) tab.';
          }
          setError(errMsg);
          setIsLoading(false);
          return;
        }
        completeAuthRedirect();
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : isId ? 'Kesalahan autentikasi' : 'Authentication error'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);
    try {
      const res = await resetPasswordForEmail(email.trim());
      if (!res.success) {
        setError(
          res.error ||
            (isId ? 'Gagal mengirim email atur ulang kata sandi.' : 'Could not send password reset email.')
        );
        return;
      }
      setSuccessMsg(
        isId
          ? `Instruksi atur ulang kata sandi telah dikirim ke ${email.trim()}. Periksa kotak masuk atau folder spam.`
          : `Password reset instructions have been sent to ${email.trim()}. Check your inbox or spam folder.`
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : isId
            ? 'Gagal mengirim email atur ulang kata sandi.'
            : 'Could not send password reset email.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickDemoSelect = async (profileId: string) => {
    await switchDemoUser(profileId);
    completeAuthRedirect();
  };

  const switchMode = (newMode: 'signin' | 'signup') => {
    setMode(newMode);
    setIsOtpSent(false);
    setIsForgotPassword(false);
    setError(null);
    setSuccessMsg(null);
  };

  const inputClassName =
    'w-full rounded-xl border border-[var(--sf-field-border)] bg-[var(--bg-inset)] py-2.5 pl-10 pr-3.5 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/25';

  return (
    <div className="relative isolate min-h-[calc(100vh-4rem)] overflow-hidden bg-[var(--bg-canvas)]">
      <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-[1.05fr_460px] lg:items-center lg:py-16">
        <div className="relative hidden min-h-[620px] flex-col justify-between overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 lg:flex">
          <div className="relative">
            <h2 className="max-w-[18ch] text-balance text-[clamp(2.6rem,4.2vw,4.2rem)] font-medium leading-[0.98] tracking-[-0.045em] text-[var(--text-primary)]">
              {isId
                ? 'Bangun bersama mahasiswa terverifikasi dari kampusmu'
                : 'Build with verified students from your campus'}
            </h2>
            <p className="mt-5 max-w-md text-pretty text-sm leading-relaxed text-[var(--text-secondary)]">
              {isId
                ? 'Masuk dengan akun Google universitas atau email kampusmu untuk melamar peran, memindai papan proyek aktif, dan berkolaborasi dalam lomba, UKM, maupun tim riset.'
                : 'Sign in with your university Google account or campus email to pitch roles, scan the live board, and match with peers across hackathons, UKM clubs, and research teams.'}
            </p>
          </div>

          <div className="relative space-y-3">
            {(isId
              ? [
                  {
                    icon: ShieldCheck,
                    title: 'Identitas kampus terverifikasi',
                    body: 'Akun .ac.id atau .edu asli menjaga jaringan ini khusus untuk mahasiswa.',
                  },
                  {
                    icon: SlidersHorizontal,
                    title: 'Pencocokan berbasis skill',
                    body: 'Lihat skor kecocokan, skill yang kurang, dan peran yang paling sesuai latar belakangmu.',
                  },
                  {
                    icon: CheckCircle2,
                    title: 'Satu tempat untuk berkarya',
                    body: 'Lamaran, undangan, dan pembaruan proyek tersimpan rapi dalam satu konsol.',
                  },
                ]
              : [
                  {
                    icon: ShieldCheck,
                    title: 'Verified campus identity',
                    body: 'A real .ac.id or .edu account keeps the network student-only.',
                  },
                  {
                    icon: SlidersHorizontal,
                    title: 'Skill-first matching',
                    body: 'See fit scores, missing skills, and the roles that match your background.',
                  },
                  {
                    icon: CheckCircle2,
                    title: 'One place to build',
                    body: 'Applications, invitations, and project updates stay in one console.',
                  },
                ]
            ).map(({ icon: Icon, title, body }) => (
              <HairlineCard key={title} innerClassName="p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--sf-action)]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">{title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {body}
                    </p>
                  </div>
                </div>
              </HairlineCard>
            ))}

            <div className="flex flex-wrap gap-1.5 pt-2">
              {PRESEEDED_UNIVERSITIES.slice(0, 8).map((university) => (
                <span
                  key={university.id}
                  className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)]"
                >
                  {university.short_name}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-md">
          <div className="sf-surface relative z-10 space-y-6 overflow-hidden rounded-3xl p-6 sm:p-8">
            {/* Brand Header */}
            <div className="space-y-2 text-center">
              <SkillForgeLogo size={48} className="mx-auto" />
              <h1 className="text-2xl font-medium tracking-tight text-[var(--text-primary)]">
                {mode === 'signin'
                  ? isId
                    ? 'Masuk ke SkillForge'
                    : 'Sign in to SkillForge'
                  : isId
                    ? 'Buat Akun Mahasiswa'
                    : 'Create Student Account'}
              </h1>
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                {isId
                  ? 'Portal universitasmu untuk pencocokan proyek kampus, tim lomba, dan rekrutmen panitia'
                  : 'Your university portal for campus project matching, hackathon teams, and committee recruitment'}
              </p>
            </div>

            {/* Demo Mode Notice Banner */}
            {!isConfigured && (
              <div className="space-y-2 rounded-2xl border border-[color-mix(in_srgb,var(--sf-gold)_35%,transparent)] bg-[color-mix(in_srgb,var(--sf-gold)_10%,var(--bg-surface))] p-3.5 text-xs text-[var(--text-primary)]">
                <div className="flex items-center gap-1.5 font-semibold text-[var(--sf-gold)]">
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isId ? 'Mode Prototipe Lintas Kampus' : 'Multi-Campus Prototype Mode'}</span>
                </div>
                <p className="text-xs leading-normal text-[var(--text-secondary)]">
                  {isId
                    ? 'Klik salah satu persona mahasiswa terverifikasi di bawah untuk menguji pencocokan lintas kampus:'
                    : 'Click any verified student persona below to test multi-campus matching:'}
                </p>
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  {INITIAL_PROFILES.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleQuickDemoSelect(p.id)}
                      className="flex cursor-pointer items-center justify-between truncate rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-left text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--sf-action)] hover:bg-[var(--bg-elevated)]"
                    >
                      <span className="truncate">{p.full_name.split(' ')[0]}</span>
                      <span className="ml-1 shrink-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--text-secondary)]">
                        {p.university?.short_name || 'UI'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Error / Success Banners */}
            {error && (
              <div
                role="alert"
                className="sf-shake flex items-start gap-2.5 rounded-xl border border-[color-mix(in_srgb,var(--sf-maroon)_35%,transparent)] bg-[color-mix(in_srgb,var(--sf-maroon)_10%,var(--bg-surface))] p-3.5 text-xs text-[var(--text-primary)]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sf-maroon)]" aria-hidden="true" />
                <span className="leading-relaxed">{error}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-[color-mix(in_srgb,var(--sf-emerald)_35%,transparent)] bg-[color-mix(in_srgb,var(--sf-emerald)_10%,var(--bg-surface))] p-3.5 text-xs text-[var(--text-primary)]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sf-emerald)]" aria-hidden="true" />
                <span className="leading-relaxed">{successMsg}</span>
              </div>
            )}

            {/* Google OAuth (University Accounts Only) */}
            {!isOtpSent && (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isGoogleLoading || isLoading}
                  className="sf-btn-secondary w-full cursor-pointer justify-center gap-2.5 bg-[var(--bg-elevated)] py-2.5 text-sm font-medium hover:bg-[var(--bg-inset)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isGoogleLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-[var(--sf-action)]" aria-hidden="true" />
                      <span>{isId ? 'Menghubungkan ke Google...' : 'Connecting to Google...'}</span>
                    </>
                  ) : (
                    <>
                      <GoogleMark className="h-4 w-4 shrink-0" />
                      <span>
                        {mode === 'signin'
                          ? isId
                            ? 'Lanjutkan dengan Google'
                            : 'Continue with Google'
                          : isId
                            ? 'Daftar dengan Google'
                            : 'Sign up with Google'}
                      </span>
                    </>
                  )}
                </button>
                <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-[var(--text-muted)]">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--sf-action)]" aria-hidden="true" />
                  <span>
                    {isId
                      ? 'Khusus akun Google universitas (.ac.id, .edu)'
                      : 'University Google accounts (.ac.id, .edu) only'}
                  </span>
                </p>

                <div className="flex items-center gap-3 pt-1">
                  <div className="h-px flex-1 bg-[var(--border-subtle)]" />
                  <span className="text-[11px] font-medium text-[var(--text-muted)]">
                    {isId ? 'atau lanjutkan dengan email kampus' : 'or continue with campus email'}
                  </span>
                  <div className="h-px flex-1 bg-[var(--border-subtle)]" />
                </div>
              </div>
            )}

            {/* SIGN IN: Auth Method Switcher (Password vs OTP) */}
            {mode === 'signin' && !isOtpSent && !isForgotPassword && (
              <div className="flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod('password');
                    setIsOtpSent(false);
                  }}
                  className={`flex-1 cursor-pointer rounded-lg py-1.5 transition-colors ${
                    authMethod === 'password'
                      ? 'bg-[var(--bg-surface)] font-semibold text-[var(--text-primary)] shadow-[0_1px_2px_rgba(31,27,22,0.06)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {isId ? 'Kata Sandi' : 'Password'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod('otp');
                    setIsOtpSent(false);
                  }}
                  className={`flex-1 cursor-pointer rounded-lg py-1.5 transition-colors ${
                    authMethod === 'otp'
                      ? 'bg-[var(--bg-surface)] font-semibold text-[var(--text-primary)] shadow-[0_1px_2px_rgba(31,27,22,0.06)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {isId ? 'Kode Email (OTP)' : 'Email Code (OTP)'}
                </button>
              </div>
            )}

            {/* STATE A: ENTER 6-DIGIT CODE */}
            {isForgotPassword ? (
              <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    {isId ? 'Alamat Email Kampus' : 'Campus Email Address'}{' '}
                    <span className="text-[var(--sf-maroon)]">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" aria-hidden="true" />
                    <input
                      type="email"
                      name="resetEmail"
                      autoComplete="email"
                      required
                      placeholder={isId ? 'mahasiswa@universitas.ac.id' : 'student@university.ac.id'}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={inputClassName}
                    />
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {isId
                      ? 'Kami akan mengirimkan tautan aman melalui email untuk memilih kata sandi baru.'
                      : "We'll email you a secure link to choose a new password."}
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={isLoading || isGoogleLoading}
                  className="sf-btn-primary w-full cursor-pointer py-3 text-xs sm:text-sm"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      {isId ? 'Mengirim tautan atur ulang...' : 'Sending reset link...'}
                    </>
                  ) : (
                    <>
                      {isId ? 'Kirim Tautan Atur Ulang' : 'Send Reset Link'}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsForgotPassword(false);
                    setError(null);
                    setSuccessMsg(null);
                  }}
                  className="w-full cursor-pointer text-center text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  {isId ? '← Kembali ke Masuk Kata Sandi' : '← Back to Password Sign In'}
                </button>
              </form>
            ) : isOtpSent ? (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    {isId ? 'Masukkan Kode Verifikasi' : 'Enter Verification Code'}
                  </label>
                  <div className="relative">
                    <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" aria-hidden="true" />
                    <input
                      type="text"
                      required
                      maxLength={8}
                      placeholder="123456"
                      value={otpToken}
                      onChange={(e) => setOtpToken(e.target.value)}
                      className="w-full rounded-xl border border-[var(--sf-field-border)] bg-[var(--bg-inset)] py-2.5 pl-10 pr-3.5 text-center font-mono text-xl font-semibold tracking-widest text-[var(--sf-action)] placeholder:text-[var(--text-muted)] focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/25"
                    />
                  </div>
                  <span className="block text-center text-xs text-[var(--text-secondary)]">
                    {isId ? 'Kode dikirim ke' : 'Code sent to'}{' '}
                    <strong className="font-semibold text-[var(--text-primary)]">{email}</strong>.{' '}
                    {isId ? 'Periksa kotak masuk atau folder spam.' : 'Check your inbox or spam folder.'}
                  </span>
                </div>

                {mode === 'signup' && (
                  <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                    {isId ? (
                      <>
                        Dengan membuat akun, kamu secara eksplisit menyetujui{' '}
                        <Link href="/terms" className="font-semibold text-[var(--sf-action)] hover:underline">
                          Syarat &amp; Ketentuan (UU ITE)
                        </Link>{' '}
                        dan{' '}
                        <Link href="/privacy" className="font-semibold text-[var(--sf-action)] hover:underline">
                          Kebijakan Privasi (UU PDP)
                        </Link>
                        , termasuk perlindungan obrolan terenkripsi saat transit dan terbatas bagi peserta.
                      </>
                    ) : (
                      <>
                        By creating an account, you explicitly consent to our{' '}
                        <Link href="/terms" className="font-semibold text-[var(--sf-action)] hover:underline">
                          Terms of Service (UU ITE)
                        </Link>{' '}
                        and{' '}
                        <Link href="/privacy" className="font-semibold text-[var(--sf-action)] hover:underline">
                          Privacy Policy (UU PDP)
                        </Link>
                        , including encrypted-in-transit and participant-restricted chat protections.
                      </>
                    )}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="sf-btn-primary w-full cursor-pointer py-3 text-xs sm:text-sm"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      {isId ? 'Memverifikasi kode...' : 'Verifying code...'}
                    </>
                  ) : isId ? (
                    'Verifikasi Kode & Masuk SkillForge'
                  ) : (
                    'Verify Code & Enter SkillForge'
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsOtpSent(false);
                    setError(null);
                  }}
                  className="w-full cursor-pointer pt-1 text-center text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--sf-action)] hover:underline"
                >
                  {isId ? '← Kirim ulang kode atau ubah email' : '← Resend code or change email'}
                </button>
              </form>
            ) : mode === 'signin' && authMethod === 'otp' ? (
              /* STATE B: SIGN IN VIA EMAIL OTP */
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    {isId ? 'Alamat Email Resmi Kampus' : 'College Issued Email Address'}
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" aria-hidden="true" />
                    <input
                      type="email"
                      name="email"
                      autoComplete="email"
                      required
                      placeholder={
                        isId
                          ? 'mahasiswa@ciputra.ac.id atau mahasiswa@ui.ac.id'
                          : 'student@ciputra.ac.id or student@ui.ac.id'
                      }
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={inputClassName}
                    />
                  </div>

                  {isAdminLoginEmail && (
                    <div className="mt-2 flex items-center gap-2 rounded-xl border border-[color-mix(in_srgb,var(--sf-emerald)_35%,transparent)] bg-[color-mix(in_srgb,var(--sf-emerald)_10%,var(--bg-surface))] p-2.5 text-xs text-[var(--sf-emerald-soft)]">
                      <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="font-medium">
                        {isId
                          ? 'Akun admin dikenali · pembatasan email kampus dilewati'
                          : 'Admin account recognized · campus email restriction bypassed'}
                      </span>
                    </div>
                  )}

                  {detectedUniv && (
                    <div className="mt-2 flex items-center gap-2 rounded-xl border border-[color-mix(in_srgb,var(--sf-action)_25%,transparent)] bg-[var(--sf-action-subtle)] p-2.5 text-xs text-[var(--text-primary)]">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--sf-action)]" aria-hidden="true" />
                      <span className="font-medium">
                        {isId ? 'Kampus Terverifikasi:' : 'Verified Campus:'}{' '}
                        <strong className="font-semibold text-[var(--text-primary)]">
                          {detectedUniv.name} ({detectedUniv.short_name})
                        </strong>
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isLoading || isGoogleLoading}
                  className="sf-btn-primary w-full cursor-pointer py-3 text-xs sm:text-sm"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      {isId ? 'Mengirim kode verifikasi...' : 'Sending verification code...'}
                    </>
                  ) : (
                    <>
                      <KeyRound className="h-4 w-4" aria-hidden="true" />
                      {isId ? 'Kirim Kode Verifikasi 6 Digit' : 'Send 6-Digit Verification Code'}
                    </>
                  )}
                </button>
              </form>
            ) : (
              /* STATE C: PASSWORD SIGN IN OR SIGN UP */
              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                {mode === 'signup' && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--text-secondary)]">
                      {isId ? 'Nama Lengkap' : 'Full Name'}{' '}
                      <span className="text-[var(--sf-maroon)]">*</span>
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" aria-hidden="true" />
                      <input
                        type="text"
                        name="fullName"
                        autoComplete="name"
                        required
                        placeholder={isId ? 'mis. Nathaniel Bonafena' : 'e.g. Nathaniel Bonafena'}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className={inputClassName}
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    {isId ? 'Alamat Email Kampus' : 'Campus Email Address'}{' '}
                    <span className="text-[var(--sf-maroon)]">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" aria-hidden="true" />
                    <input
                      type="email"
                      name="email"
                      autoComplete="email"
                      required
                      placeholder={isId ? 'mahasiswa@universitas.ac.id' : 'student@university.ac.id'}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={inputClassName}
                    />
                  </div>

                  {isAdminLoginEmail && (
                    <div className="mt-2 flex items-center gap-2 rounded-xl border border-[color-mix(in_srgb,var(--sf-emerald)_35%,transparent)] bg-[color-mix(in_srgb,var(--sf-emerald)_10%,var(--bg-surface))] p-2.5 text-xs text-[var(--sf-emerald-soft)]">
                      <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="font-medium">
                        {isId
                          ? 'Akun admin dikenali · pembatasan email kampus dilewati'
                          : 'Admin account recognized · campus email restriction bypassed'}
                      </span>
                    </div>
                  )}

                  {detectedUniv && (
                    <div className="mt-2 flex items-center gap-2 rounded-xl border border-[color-mix(in_srgb,var(--sf-action)_25%,transparent)] bg-[var(--sf-action-subtle)] p-2.5 text-xs text-[var(--text-primary)]">
                      <Building2 className="h-4 w-4 shrink-0 text-[var(--sf-action)]" aria-hidden="true" />
                      <span>
                        {isId ? 'Kampus Terdeteksi:' : 'Detected Campus:'}{' '}
                        <strong className="font-semibold text-[var(--text-primary)]">{detectedUniv.name}</strong>
                      </span>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-medium text-[var(--text-secondary)]">
                      {isId ? 'Kata Sandi' : 'Password'}{' '}
                      <span className="text-[var(--sf-maroon)]">*</span>
                    </label>
                    {mode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsForgotPassword(true);
                          setError(null);
                          setSuccessMsg(null);
                        }}
                        className="cursor-pointer text-[11px] font-semibold text-[var(--sf-action)] hover:underline"
                      >
                        {isId ? 'Lupa kata sandi?' : 'Forgot password?'}
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" aria-hidden="true" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      required={isConfigured}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl border border-[var(--sf-field-border)] bg-[var(--bg-inset)] py-2.5 pl-10 pr-10 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/25"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={
                        showPassword
                          ? isId
                            ? 'Sembunyikan kata sandi'
                            : 'Hide password'
                          : isId
                            ? 'Tampilkan kata sandi'
                            : 'Show password'
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg p-1.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                    </button>
                  </div>
                </div>

                {mode === 'signup' && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[var(--text-secondary)]">
                      {isId ? 'Konfirmasi Kata Sandi' : 'Confirm Password'}{' '}
                      <span className="text-[var(--sf-maroon)]">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" aria-hidden="true" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        name="confirmPassword"
                        autoComplete="new-password"
                        required
                        placeholder={isId ? 'Masukkan ulang kata sandimu' : 'Re-enter your password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full rounded-xl border border-[var(--sf-field-border)] bg-[var(--bg-inset)] py-2.5 pl-10 pr-10 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/25"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((value) => !value)}
                        aria-label={
                          showConfirmPassword
                            ? isId
                              ? 'Sembunyikan konfirmasi kata sandi'
                              : 'Hide confirmed password'
                            : isId
                              ? 'Tampilkan konfirmasi kata sandi'
                              : 'Show confirmed password'
                        }
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg p-1.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                      >
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                      </button>
                    </div>
                  </div>
                )}

                {mode === 'signup' && (
                  <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                    {isId ? (
                      <>
                        Dengan membuat akun, kamu secara eksplisit menyetujui{' '}
                        <Link href="/terms" className="font-semibold text-[var(--sf-action)] hover:underline">
                          Syarat &amp; Ketentuan (UU ITE)
                        </Link>{' '}
                        dan{' '}
                        <Link href="/privacy" className="font-semibold text-[var(--sf-action)] hover:underline">
                          Kebijakan Privasi (UU PDP)
                        </Link>
                        , termasuk perlindungan obrolan terenkripsi saat transit dan terbatas bagi peserta.
                      </>
                    ) : (
                      <>
                        By creating an account, you explicitly consent to our{' '}
                        <Link href="/terms" className="font-semibold text-[var(--sf-action)] hover:underline">
                          Terms of Service (UU ITE)
                        </Link>{' '}
                        and{' '}
                        <Link href="/privacy" className="font-semibold text-[var(--sf-action)] hover:underline">
                          Privacy Policy (UU PDP)
                        </Link>
                        , including encrypted-in-transit and participant-restricted chat protections.
                      </>
                    )}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isLoading || isGoogleLoading}
                  className="sf-btn-primary w-full cursor-pointer py-3 text-xs sm:text-sm"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      {mode === 'signin'
                        ? isId
                          ? 'Sedang masuk...'
                          : 'Signing in...'
                        : isId
                          ? 'Membuat akun...'
                          : 'Creating account...'}
                    </>
                  ) : mode === 'signin' ? (
                    <>
                      {isId ? 'Masuk' : 'Sign In'}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      {isId ? 'Buat Akun & Kirim Kode Verifikasi' : 'Create Account & Send Verification Code'}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* Toggle Mode */}
            <div className="border-t border-[var(--border-subtle)] pt-3 text-center">
              {mode === 'signin' ? (
                <p className="text-xs text-[var(--text-secondary)]">
                  {isId ? 'Belum punya akun?' : "Don't have an account yet?"}{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className="cursor-pointer font-semibold text-[var(--sf-action)] hover:underline"
                  >
                    {isId ? 'Daftar' : 'Sign Up'}
                  </button>
                </p>
              ) : (
                <p className="text-xs text-[var(--text-secondary)]">
                  {isId ? 'Sudah punya akun?' : 'Already have an account?'}{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="cursor-pointer font-semibold text-[var(--sf-action)] hover:underline"
                  >
                    {isId ? 'Masuk' : 'Sign In'}
                  </button>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] px-4 py-12">
          <div className="mx-auto max-w-md space-y-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-[var(--bg-elevated)]" />
            <div className="mx-auto h-6 w-48 rounded-lg bg-[var(--bg-elevated)]" />
            <div className="h-10 w-full rounded-xl bg-[var(--bg-elevated)]" />
            <div className="h-10 w-full rounded-xl bg-[var(--bg-elevated)]" />
            <div className="h-11 w-full rounded-xl bg-[var(--bg-elevated)]" />
          </div>
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
