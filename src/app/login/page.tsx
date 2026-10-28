'use client';

import React, { useState, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { INITIAL_PROFILES } from '@/lib/initialData';
import { resolveUniversityByEmail, PRESEEDED_UNIVERSITIES } from '@/lib/universities';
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
} from 'lucide-react';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'signin';

  const { signIn, signUp, sendOtp, verifyOtp, isConfigured, switchDemoUser } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [authMethod, setAuthMethod] = useState<'otp' | 'password'>('otp');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    try {
      const res = await sendOtp(email.trim());
      if (!res.success) {
        setError(res.error || 'Failed to send OTP code');
        setIsLoading(false);
        return;
      }
      setIsOtpSent(true);
      setSuccessMsg(`A 6-digit code has been sent to ${email}. Check your college inbox!`);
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
        setError(res.error || 'Invalid OTP code');
        setIsLoading(false);
        return;
      }
      router.push('/');
    } catch (err: any) {
      setError(err?.message || 'Verification error');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      if (mode === 'signup') {
        const res = await signUp(email.trim(), password, fullName.trim());
        if (!res.success) {
          setError(res.error || 'Failed to sign up');
          setIsLoading(false);
          return;
        }
        router.push('/onboarding');
      } else {
        const res = await signIn(email.trim(), password);
        if (!res.success) {
          setError(res.error || 'Failed to sign in');
          setIsLoading(false);
          return;
        }
        router.push('/');
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickDemoSelect = async (profileId: string) => {
    await switchDemoUser(profileId);
    router.push('/');
  };

  return (
    <div className="container mx-auto px-4 max-w-md py-12">
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xl shadow-slate-200/50 overflow-hidden p-6 sm:p-8 space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center mx-auto shadow-md">
            <Sparkles className="w-6 h-6 text-indigo-400" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            {mode === 'signin' ? 'Sign in to SkillForge' : 'Create Student Account'}
          </h1>
          <p className="text-xs text-slate-500 font-medium">
            Your university portal for project matching, hackathon teams, and committee recruitment.
          </p>
        </div>

        {/* Demo Mode Notice Banner */}
        {!isConfigured && (
          <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs space-y-2">
            <div className="flex items-center gap-1.5 font-bold">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Multi-Campus Prototype Mode</span>
            </div>
            <p className="text-[11px] text-amber-800 leading-normal">
              Click any verified student persona below to test multi-campus matching instantly:
            </p>
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              {INITIAL_PROFILES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleQuickDemoSelect(p.id)}
                  className="px-2.5 py-1.5 rounded-xl bg-white border border-amber-300/80 hover:border-indigo-500 hover:bg-indigo-50 text-[11px] font-bold text-slate-900 text-left truncate transition-colors flex items-center justify-between shadow-2xs"
                >
                  <span className="truncate text-slate-900">{p.full_name.split(' ')[0]}</span>
                  <span className="text-[9px] px-1 rounded bg-amber-200 text-amber-900 ml-1 shrink-0 font-extrabold">
                    {p.university?.short_name || 'UI'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Error / Success Banners */}
        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Auth Method Switcher (OTP vs Password) */}
        <div className="flex rounded-2xl bg-slate-100 p-1 border border-slate-200 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setAuthMethod('otp');
              setIsOtpSent(false);
            }}
            className={`flex-1 py-1.5 rounded-xl transition-all ${
              authMethod === 'otp' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Universal Email OTP (Code)
          </button>
          <button
            type="button"
            onClick={() => setAuthMethod('password')}
            className={`flex-1 py-1.5 rounded-xl transition-all ${
              authMethod === 'password' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Password
          </button>
        </div>

        {/* METHOD 1: Universal 6-Digit Email OTP */}
        {authMethod === 'otp' ? (
          !isOtpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  College Issued Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    placeholder="student@ui.ac.id or student@itb.ac.id"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-2xs"
                  />
                </div>

                {/* Live Campus Domain Match Indicator */}
                {detectedUniv ? (
                  <div className="mt-2 p-2.5 rounded-xl bg-indigo-50/80 border border-indigo-200 flex items-center gap-2 text-xs text-indigo-900">
                    <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span className="font-semibold">
                      Verified Campus: <strong className="font-extrabold text-indigo-950">{detectedUniv.name} ({detectedUniv.short_name})</strong>
                    </span>
                  </div>
                ) : email.includes('@') && email.split('@')[1].length > 2 ? (
                  <div className="mt-2 p-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
                    ℹ️ For campus matching, use your official university email (e.g. .ac.id or .edu).
                  </div>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isLoading ? (
                  'Sending Code...'
                ) : (
                  <>
                    <KeyRound className="w-4 h-4 text-indigo-400" />
                    Send 6-Digit Verification Code
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Enter 6-Digit Code
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="123456"
                    value={otpToken}
                    onChange={(e) => setOtpToken(e.target.value)}
                    className="w-full text-center tracking-widest text-lg font-bold pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-2xs"
                  />
                </div>
                {!isConfigured && (
                  <span className="text-[10px] text-slate-500 block text-center font-medium">
                    (In prototype mode, any 6-digit code logs you in)
                  </span>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-emerald-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isLoading ? 'Verifying...' : 'Verify & Enter SkillForge'}
              </button>

              <button
                type="button"
                onClick={() => setIsOtpSent(false)}
                className="w-full text-center text-xs font-semibold text-slate-600 hover:text-slate-900 hover:underline pt-1"
              >
                &larr; Resend code or change email
              </button>
            </form>
          )
        ) : (
          /* METHOD 2: Email + Password */
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Adrian Pratama"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-2xs"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Campus Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="student@university.ac.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-2xs"
                />
              </div>

              {detectedUniv && (
                <div className="mt-2 p-2.5 rounded-xl bg-indigo-50/80 border border-indigo-200 flex items-center gap-2 text-xs text-indigo-900">
                  <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>
                    Detected Campus: <strong>{detectedUniv.name}</strong>
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required={isConfigured}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-2xs"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLoading ? (
                'Processing...'
              ) : mode === 'signin' ? (
                <>
                  Sign In
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  Register & Complete Profile
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {/* Toggle Mode */}
        <div className="text-center pt-2 border-t border-slate-100">
          {mode === 'signin' ? (
            <p className="text-xs text-slate-600">
              Don&apos;t have an account yet?{' '}
              <button
                type="button"
                onClick={() => setMode('signup')}
                className="font-bold text-indigo-600 hover:underline"
              >
                Sign Up
              </button>
            </p>
          ) : (
            <p className="text-xs text-slate-600">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => setMode('signin')}
                className="font-bold text-indigo-600 hover:underline"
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
    <Suspense fallback={<div className="container mx-auto p-12 text-center text-xs">Loading...</div>}>
      <LoginContent />
    </Suspense>
  );
}
