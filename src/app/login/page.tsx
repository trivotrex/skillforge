'use client';

import React, { useState, useMemo, useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { INITIAL_PROFILES } from '@/lib/initialData';
import { SkillForgeLogo } from '@/components/ui/SkillForgeLogo';
import { resolveUniversityByEmail } from '@/lib/universities';
import {
  Sparkles,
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
      setSuccessMsg(`A verification code has been dispatched to ${email}. Check your inbox!`);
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
              `Account registered! We've sent a 6-digit verification code to ${submittedEmail}. Check your inbox or spam folder!`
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
    <div className="container mx-auto px-4 max-w-md py-12">
      <div className="bg-[#0f172a] rounded-3xl border border-[#1e2d4a] shadow-2xl shadow-black/60 overflow-hidden p-6 sm:p-8 space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <SkillForgeLogo size={48} className="mx-auto" />
          <h1 className="text-2xl font-black text-white tracking-tight">
            {mode === 'signin' ? 'Sign in to SkillForge' : 'Create Student Account'}
          </h1>
          <p className="text-xs text-slate-400 font-medium">
            Your university portal for campus project matching, hackathon teams, and committee recruitment.
          </p>
        </div>

        {/* Demo Mode Notice Banner */}
        {!isConfigured && (
          <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-800/60 text-amber-300 text-xs space-y-2">
            <div className="flex items-center gap-1.5 font-bold">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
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
                  className="px-2.5 py-1.5 rounded-xl bg-[#16223e] border border-amber-800/60 hover:border-sky-400 hover:bg-[#1a2b50] text-[11px] font-bold text-white text-left truncate transition-colors flex items-center justify-between cursor-pointer"
                >
                  <span className="truncate text-white">{p.full_name.split(' ')[0]}</span>
                  <span className="text-[9px] px-1 rounded bg-amber-900/80 text-amber-300 ml-1 shrink-0 font-extrabold border border-amber-700/50">
                    {p.university?.short_name || 'UI'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Error / Success Banners */}
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-950/60 border border-rose-800/80 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 rounded-2xl bg-emerald-950/60 border border-emerald-800/80 text-emerald-200 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* SIGN IN: Auth Method Switcher (Password vs OTP) */}
        {mode === 'signin' && (
          <div className="flex rounded-2xl bg-[#0c1427] p-1 border border-[#1e2d4a] text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setAuthMethod('password');
                setIsOtpSent(false);
              }}
              className={`flex-1 py-1.5 rounded-xl transition-all ${
                authMethod === 'password'
                  ? 'bg-[#1a2744] text-sky-300 shadow-sm border border-sky-800/50'
                  : 'text-slate-400 hover:text-white'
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
              className={`flex-1 py-1.5 rounded-xl transition-all ${
                authMethod === 'otp'
                  ? 'bg-[#1a2744] text-sky-300 shadow-sm border border-sky-800/50'
                  : 'text-slate-400 hover:text-white'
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
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                Enter Verification Code
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  maxLength={8}
                  placeholder="123456"
                  value={otpToken}
                  onChange={(e) => setOtpToken(e.target.value)}
                  className="w-full text-center tracking-widest text-xl font-bold pl-10 pr-3.5 py-2.5 rounded-xl border border-[#1e2d4a] bg-[#0c1427] text-sky-300 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <span className="text-[11px] text-slate-400 block text-center">
                Code sent to <strong className="text-white">{email}</strong>. Check inbox & spam folder!
              </span>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? 'Verifying...' : 'Verify Code & Enter SkillForge'}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsOtpSent(false);
                setError(null);
              }}
              className="w-full text-center text-xs font-semibold text-slate-400 hover:text-sky-400 hover:underline pt-1 cursor-pointer"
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
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                College Issued Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  placeholder="student@ciputra.ac.id or student@ui.ac.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-[#1e2d4a] bg-[#0c1427] text-white font-medium placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              {detectedUniv && (
                <div className="mt-2 p-2.5 rounded-xl bg-blue-950/60 border border-blue-800/60 flex items-center gap-2 text-xs text-blue-200">
                  <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
                  <span className="font-semibold">
                    Verified Campus: <strong className="font-extrabold text-white">{detectedUniv.name} ({detectedUniv.short_name})</strong>
                  </span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                'Dispatching Code...'
              ) : (
                <>
                  <KeyRound className="w-4 h-4 text-sky-200" />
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
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Full Name <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    name="fullName"
                    autoComplete="name"
                    required
                    placeholder="e.g. Nathaniel Bonafena"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-[#1e2d4a] bg-[#0c1427] text-white font-medium placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                Campus Email Address <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  placeholder="student@university.ac.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-[#1e2d4a] bg-[#0c1427] text-white font-medium placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              {detectedUniv && (
                <div className="mt-2 p-2.5 rounded-xl bg-blue-950/60 border border-blue-800/60 flex items-center gap-2 text-xs text-blue-200">
                  <Building2 className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>
                    Detected Campus: <strong className="text-white">{detectedUniv.name}</strong>
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                Password <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  required={isConfigured}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full text-sm pl-10 pr-10 py-2.5 rounded-xl border border-[#1e2d4a] bg-[#0c1427] text-white font-medium placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition-colors hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Confirm Password <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    autoComplete="new-password"
                    required
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full text-sm pl-10 pr-10 py-2.5 rounded-xl border border-[#1e2d4a] bg-[#0c1427] text-white font-medium placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((value) => !value)}
                    aria-label={showConfirmPassword ? 'Hide confirmed password' : 'Show confirmed password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition-colors hover:text-white"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                mode === 'signin' ? 'Signing in...' : 'Processing...'
              ) : mode === 'signin' ? (
                <>
                  Sign In
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  Create Account & Send Verification Code
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {/* Toggle Mode */}
        <div className="text-center pt-2 border-t border-[#1e2d4a]">
          {mode === 'signin' ? (
            <p className="text-xs text-slate-400">
              Don&apos;t have an account yet?{' '}
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="font-bold text-sky-400 hover:text-sky-300 hover:underline cursor-pointer"
              >
                Sign Up
              </button>
            </p>
          ) : (
            <p className="text-xs text-slate-400">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="font-bold text-sky-400 hover:text-sky-300 hover:underline cursor-pointer"
              >
                Sign In
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="container mx-auto p-12 text-center text-xs text-slate-400">Loading...</div>}>
      <LoginContent />
    </Suspense>
  );
}
