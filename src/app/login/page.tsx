'use client';

import React, { useState, useMemo, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { INITIAL_PROFILES } from '@/lib/initialData';
import { SkillForgeLogo } from '@/components/ui/SkillForgeLogo';
import { HairlineCard } from '@/components/ui/hairline-primitives';
import { PRESEEDED_UNIVERSITIES, resolveUniversityByEmail } from '@/lib/universities';
import { isAdminEmail } from '@/lib/admin';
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

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'signin';
  const redirectParam = searchParams.get('redirect');
  const targetPath =
    redirectParam &&
    redirectParam.startsWith('/') &&
    !redirectParam.startsWith('//') &&
    !redirectParam.includes('\\')
      ? redirectParam
      : '/dashboard';

  const { user, signIn, signUp, sendOtp, verifyOtp, isConfigured, switchDemoUser } = useAuth();
  const redirectingRef = useRef(false);

  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [authMethod, setAuthMethod] = useState<'otp' | 'password'>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [otpToken, setOtpToken] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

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

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    try {
      const res = await sendOtp(email.trim());
      if (!res.success) {
        setError(res.error || 'Failed to send OTP code. Please check your email.');
        setIsLoading(false);
        return;
      }
      setIsOtpSent(true);
      setSuccessMsg(`A verification code has been dispatched to ${email}. Check your inbox.`);
    } catch (err: any) {
      setError(err?.message || 'Error sending OTP');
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
        setError(res.error || 'Invalid or expired OTP code. Please check your code or retry.');
        setIsLoading(false);
        return;
      }
      // Bug #8: Route completed profiles to /dashboard, incomplete profiles to /onboarding
      const p = res.profile;
      const isComplete = Boolean(
        p &&
        (p.full_name || (p as any).username) &&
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
    } catch (err: any) {
      setError(err?.message || 'Verification error');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    // Read from the live form so browser password autofill can never leave the
    // submitted values out of sync with what the visitor sees in the fields.
    const formData = new FormData(e.currentTarget);
    const submittedEmail = String(formData.get('email') ?? email).trim();
    const submittedPassword = String(formData.get('password') ?? password);
    const submittedConfirmPassword = String(formData.get('confirmPassword') ?? confirmPassword);
    const submittedFullName = String(formData.get('fullName') ?? fullName).trim();

    try {
      if (mode === 'signup') {
        if (submittedPassword.length < 6) {
          setError('Password must be at least 6 characters.');
          setIsLoading(false);
          return;
        }
        if (submittedPassword !== submittedConfirmPassword) {
          setError('Passwords do not match.');
          setIsLoading(false);
          return;
        }
        const res = await signUp(submittedEmail, submittedPassword, submittedFullName);
        if (!res.success) {
          setError(res.error || 'Failed to sign up');
          setIsLoading(false);
          return;
        }
        if (res.requiresVerification) {
          setIsOtpSent(true);
          setSuccessMsg(
            res.message ||
              `Account registered. We've sent a 6-digit verification code to ${submittedEmail}. Check your inbox or spam folder.`
          );
          setIsLoading(false);
          return;
        }
        router.push('/onboarding');
      } else {
        const res = await signIn(submittedEmail, submittedPassword);
        if (!res.success) {
          let errMsg = res.error || 'Failed to sign in';
          if (errMsg.toLowerCase().includes('invalid login credentials')) {
            errMsg =
              'Invalid email or password. If you just signed up, please verify your email code first, or use the Email Code (OTP) tab.';
          }
          setError(errMsg);
          setIsLoading(false);
          return;
        }
        completeAuthRedirect();
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication error');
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
    setError(null);
    setSuccessMsg(null);
  };

  return (
    <div className="relative isolate min-h-[calc(100vh-4rem)] overflow-hidden bg-[var(--bg-canvas)]">
      <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-[1.05fr_460px] lg:items-center lg:py-16">
        <div className="relative hidden min-h-[620px] flex-col justify-between overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 lg:flex">
          <div className="relative">
            <h2 className="max-w-[18ch] text-balance text-[clamp(2.6rem,4.2vw,4.2rem)] font-medium leading-[0.98] tracking-[-0.045em] text-[var(--text-primary)]">
              Build with verified students from your campus
            </h2>
            <p className="mt-5 max-w-md text-pretty text-sm leading-relaxed text-[var(--text-secondary)]">
              Sign in to pitch a role, scan the live board, and match with verified students across
              hackathons, startups, UKM clubs, and capstone research.
            </p>
          </div>

          <div className="relative space-y-3">
            {[
              {
                icon: ShieldCheck,
                title: 'Verified campus identity',
                body: 'A real .ac.id or .edu email keeps the network student-only.',
              },
              {
                icon: SlidersHorizontal,
                title: 'Skill-first matching',
                body: 'See fit scores, missing skills, and the roles that actually match you.',
              },
              {
                icon: CheckCircle2,
                title: 'One place to build',
                body: 'Applications, invitations, and project updates stay in one console.',
              },
            ].map(({ icon: Icon, title, body }) => (
              <HairlineCard key={title} innerClassName="p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--sf-action)]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">{title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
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
                  className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[10px] font-semibold tracking-wide text-[var(--text-muted)]"
                >
                  {university.short_name}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-md">
          <div className="relative z-10 overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[0_30px_80px_-50px_rgba(0,0,0,0.55)] sm:p-8 space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <SkillForgeLogo size={48} className="mx-auto" />
          <h1 className="text-2xl font-medium text-[var(--text-primary)] tracking-tight">
            {mode === 'signin' ? 'Sign in to SkillForge' : 'Create Student Account'}
          </h1>
          <p className="text-xs text-[var(--text-secondary)] font-medium">
            Your university portal for campus project matching, hackathon teams, and committee recruitment.
          </p>
        </div>

        {/* Demo Mode Notice Banner */}
        {!isConfigured && (
          <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-800/60 text-amber-300 text-xs space-y-2">
            <div className="flex items-center gap-1.5 font-bold">
              <KeyRound className="w-3.5 h-3.5 text-[var(--sf-action)]" />
              <span>Multi-Campus Prototype Mode</span>
            </div>
            <p className="text-[11px] text-amber-300/80 leading-normal">
              Click any verified student persona below to test multi-campus matching instantly:
            </p>
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              {INITIAL_PROFILES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleQuickDemoSelect(p.id)}
                  className="px-2.5 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-amber-800/60 hover:border-[var(--sf-action)] hover:bg-[var(--bg-surface)] text-[11px] font-bold text-[var(--text-primary)] text-left truncate transition-colors flex items-center justify-between cursor-pointer"
                >
                  <span className="truncate text-[var(--text-primary)]">{p.full_name.split(' ')[0]}</span>
                  <span className="text-[10px] px-1 rounded bg-amber-900/80 text-amber-300 ml-1 shrink-0 font-semibold border border-amber-700/50">
                    {p.university?.short_name || 'UI'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Error / Success Banners */}
        {error && (
          <div role="alert" className="sf-shake p-3.5 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div role="status" className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-800/80 text-emerald-200 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* SIGN IN: Auth Method Switcher (Password vs OTP) */}
        {mode === 'signin' && (
          <div className="flex rounded-xl bg-[var(--bg-inset)] p-1 border border-[var(--border-subtle)] text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setAuthMethod('password');
                setIsOtpSent(false);
              }}
              className={`flex-1 py-1.5 rounded-lg transition-colors ${
                authMethod === 'password'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Password
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMethod('otp');
                setIsOtpSent(false);
              }}
              className={`flex-1 py-1.5 rounded-lg transition-colors ${
                authMethod === 'otp'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Email Code (OTP)
            </button>
          </div>
        )}

        {/* =========================================================================
            STATE A: ENTER 6-DIGIT CODE (Common for OTP Sign In & After Signup Dispatch)
           ========================================================================= */}
        {isOtpSent ? (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Enter Verification Code
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  maxLength={8}
                  placeholder="123456"
                  value={otpToken}
                  onChange={(e) => setOtpToken(e.target.value)}
                  className="w-full text-center tracking-widest text-xl font-bold pl-10 pr-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--sf-accent-soft)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <span className="text-[11px] text-[var(--text-secondary)] block text-center">
                Code sent to <strong className="text-[var(--text-primary)]">{email}</strong>. Check your inbox or spam folder.
              </span>
            </div>

            {mode === 'signup' && (
              <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                By creating an account, you explicitly consent to our{' '}
                <Link href="/terms" className="font-semibold text-[var(--sf-action)] hover:underline">
                  Terms of Service (UU ITE)
                </Link>{' '}
                and{' '}
                <Link href="/privacy" className="font-semibold text-[var(--sf-action)] hover:underline">
                  Privacy Policy (UU PDP)
                </Link>
                , including End-to-End Encrypted chat protections.
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="sf-btn-primary w-full py-3 text-xs sm:text-sm"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Verifying code...
                </>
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
              className="w-full text-center text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--sf-accent-soft)] hover:underline pt-1 cursor-pointer"
            >
              &larr; Resend code or change email
            </button>
          </form>
        ) : mode === 'signin' && authMethod === 'otp' ? (
          /* =========================================================================
              STATE B: SIGN IN VIA EMAIL OTP
             ========================================================================= */
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                College Issued Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  placeholder="student@ciputra.ac.id or student@ui.ac.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              {isAdminLoginEmail && (
                <div className="mt-2 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2 text-xs text-[var(--sf-emerald-soft)]">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span className="font-semibold">
                    Admin account recognized · campus email restriction bypassed
                  </span>
                </div>
              )}

              {detectedUniv && (
                <div className="mt-2 p-2.5 rounded-xl bg-blue-950/60 border border-blue-800/60 flex items-center gap-2 text-xs text-blue-200">
                  <ShieldCheck className="w-4 h-4 text-[var(--sf-accent-soft)] shrink-0" />
                  <span className="font-semibold">
                    Verified Campus: <strong className="font-semibold text-[var(--text-primary)]">{detectedUniv.name} ({detectedUniv.short_name})</strong>
                  </span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="sf-btn-primary w-full py-3 text-xs sm:text-sm"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Sending verification code...
                </>
              ) : (
                <>
                  <KeyRound className="w-4 h-4" />
                  Send 6-Digit Verification Code
                </>
              )}
            </button>
          </form>
        ) : (
          /* =========================================================================
              STATE C: PASSWORD SIGN IN OR SIGN UP (Email + Password + OTP verification)
             ========================================================================= */
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Full Name <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    name="fullName"
                    autoComplete="name"
                    required
                    placeholder="e.g. Nathaniel Bonafena"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Campus Email Address <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  placeholder="student@university.ac.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              {isAdminLoginEmail && (
                <div className="mt-2 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2 text-xs text-[var(--sf-emerald-soft)]">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span className="font-semibold">
                    Admin account recognized · campus email restriction bypassed
                  </span>
                </div>
              )}

              {detectedUniv && (
                <div className="mt-2 p-2.5 rounded-xl bg-blue-950/60 border border-blue-800/60 flex items-center gap-2 text-xs text-blue-200">
                  <Building2 className="w-4 h-4 text-[var(--sf-accent-soft)] shrink-0" />
                  <span>
                    Detected Campus: <strong className="text-[var(--text-primary)]">{detectedUniv.name}</strong>
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Password <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  required={isConfigured}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full text-sm pl-10 pr-10 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Confirm Password <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    autoComplete="new-password"
                    required
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full text-sm pl-10 pr-10 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((value) => !value)}
                    aria-label={showConfirmPassword ? 'Hide confirmed password' : 'Show confirmed password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'signup' && (
              <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                By creating an account, you explicitly consent to our{' '}
                <Link href="/terms" className="font-semibold text-[var(--sf-action)] hover:underline">
                  Terms of Service (UU ITE)
                </Link>{' '}
                and{' '}
                <Link href="/privacy" className="font-semibold text-[var(--sf-action)] hover:underline">
                  Privacy Policy (UU PDP)
                </Link>
                , including End-to-End Encrypted chat protections.
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="sf-btn-primary w-full py-3 text-xs sm:text-sm"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  {mode === 'signin' ? 'Signing in...' : 'Creating account...'}
                </>
              ) : mode === 'signin' ? (
                <>
                  Sign In
                  <ArrowRight className="w-4 h-4 translate-x-[0.5px]" />
                </>
              ) : (
                <>
                  Create Account &amp; Send Verification Code
                  <ArrowRight className="w-4 h-4 translate-x-[0.5px]" />
                </>
              )}
            </button>
          </form>
        )}

        {/* Toggle Mode */}
        <div className="text-center pt-2 border-t border-[var(--border-subtle)]">
          {mode === 'signin' ? (
            <p className="text-xs text-[var(--text-secondary)]">
              Don&apos;t have an account yet?{' '}
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="font-bold text-[var(--sf-accent-soft)] hover:text-[var(--sf-accent-soft)] hover:underline cursor-pointer"
              >
                Sign Up
              </button>
            </p>
          ) : (
            <p className="text-xs text-[var(--text-secondary)]">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="font-bold text-[var(--sf-accent-soft)] hover:text-[var(--sf-accent-soft)] hover:underline cursor-pointer"
              >
                Sign In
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
          <div className="mx-auto max-w-md rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 space-y-5 animate-pulse">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-[var(--bg-elevated)]" />
            <div className="mx-auto h-6 w-48 rounded bg-[var(--bg-elevated)]" />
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
