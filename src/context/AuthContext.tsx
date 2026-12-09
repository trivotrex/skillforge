'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured, dataService } from '@/lib/supabaseClient';
import { Profile, SubscriptionTier, University } from '@/types/database';
import { INITIAL_PROFILES } from '@/lib/initialData';
import {
  resolveUniversityByEmail,
  validateCampusEmail,
  verifyCampusAccountEmail,
} from '@/lib/universities';
import type { AuthUserMetadata } from '@/lib/emailAutofill';
import { normalizeTier } from '@/lib/subscription';
import { isAdminEmail } from '@/lib/admin';

interface AuthContextType {
  user: { id: string; email?: string } | null;
  profile: Profile | null;
  authMetadata: AuthUserMetadata | null;
  oauthError: string | null;
  clearOAuthError: () => void;
  isAdmin: boolean;
  isLoading: boolean;
  isLoadingProfile: boolean;
  isConfigured: boolean;
  needsOnboarding: boolean;
  subscriptionTier: SubscriptionTier;
  refreshProfile: () => Promise<Profile | null>;
  signIn: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  signInWithGoogle: (redirectPath?: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, password?: string, fullName?: string) => Promise<{ success: boolean; error?: string; requiresVerification?: boolean; message?: string }>;
  sendOtp: (email: string) => Promise<{ success: boolean; error?: string }>;
  verifyOtp: (email: string, token: string) => Promise<{ success: boolean; error?: string; profile?: Profile | null }>;
  resetPasswordForEmail: (email: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  updateProfile: (data: Partial<Profile>) => Promise<Profile>;
  switchDemoUser: (userId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function extractAuthMetadata(sessionUser?: Session['user'] | null): AuthUserMetadata | null {
  if (!sessionUser) return null;
  const meta = (sessionUser.user_metadata ?? {}) as Record<string, unknown>;
  const appMeta = (sessionUser.app_metadata ?? {}) as Record<string, unknown>;
  const fullName =
    typeof meta.full_name === 'string'
      ? meta.full_name
      : typeof meta.name === 'string'
        ? meta.name
        : undefined;
  const avatarUrl =
    typeof meta.avatar_url === 'string'
      ? meta.avatar_url
      : typeof meta.picture === 'string'
        ? meta.picture
        : undefined;
  const provider = typeof appMeta.provider === 'string' ? appMeta.provider : undefined;
  const hostedDomain = typeof meta.hd === 'string' ? meta.hd : undefined;
  return { fullName, avatarUrl, provider, hostedDomain };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authMetadata, setAuthMetadata] = useState<AuthUserMetadata | null>(null);
  const [oauthError, setOAuthError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [subscriptionTier, setSubscriptionTier] = useState<SubscriptionTier>('free');
  const configured = isSupabaseConfigured();

  const clearOAuthError = () => setOAuthError(null);

  const loadUserProfile = async (
    userId: string,
    email?: string,
    metadataTier?: string | null,
    resolvedUniversity?: University | null
  ): Promise<Profile | null> => {
    try {
      setIsLoadingProfile(true);
      let prof = await dataService.getProfile(userId);
      if (!prof && email) {
        // Auto-provision profile with detected university; keep full_name empty so
        // onboarding can recommend email/OAuth autofill without forcing it.
        const detectedUniv = resolvedUniversity ?? resolveUniversityByEmail(email);
        prof = await dataService.upsertProfile({
          id: userId,
          college_email: email,
          full_name: '',
          university_id: detectedUniv?.id,
          university: detectedUniv || undefined,
          major: '',
          cohort_year: new Date().getFullYear(),
          skill_tags: [],
          bio: '',
          portfolio_url: '',
          is_available_for_workmates: true,
          subscription_tier: 'free',
        });
      }

      const adminAccount = isAdminEmail(email ?? prof?.college_email);
      const resolvedTier = adminAccount
        ? 'pro'
        : normalizeTier(prof?.subscription_tier ?? metadataTier ?? 'free');
      if (prof) {
        prof = {
          ...prof,
          avatar_url: prof.avatar_url || '',
          banner_url: prof.banner_url || '',
          subscription_tier: resolvedTier,
        };
      }
      setSubscriptionTier(resolvedTier);
      setProfile(prof);
      return prof;
    } catch (err) {
      console.error('Failed to load user profile', err);
      return null;
    } finally {
      setIsLoadingProfile(false);
    }
  };

  useEffect(() => {
    let mounted = true;

    async function handleSession(session: Session | null) {
      if (!mounted) return;
      if (!session?.user) {
        setUser(null);
        setProfile(null);
        setAuthMetadata(null);
        return;
      }

      const verification = await verifyCampusAccountEmail(session.user.email);
      if (!mounted) return;

      if (!verification.allowed) {
        setUser(null);
        setProfile(null);
        setAuthMetadata(null);

        // Let /auth/callback handle cleanup and redirect when on the callback route.
        const onCallbackRoute =
          typeof window !== 'undefined' && window.location.pathname.startsWith('/auth/callback');
        if (!onCallbackRoute) {
          try {
            await fetch('/api/auth/reject-oauth', {
              method: 'POST',
              headers: { Authorization: `Bearer ${session.access_token}` },
            });
          } catch {
            // Best-effort server cleanup.
          }
          await supabase.auth.signOut();
          if (mounted) {
            setOAuthError(
              verification.error ||
                'Only verified university Google accounts are permitted on SkillForge.'
            );
          }
        }
        return;
      }

      setOAuthError(null);
      setUser({ id: session.user.id, email: session.user.email });
      setAuthMetadata(extractAuthMetadata(session.user));
      await loadUserProfile(
        session.user.id,
        session.user.email,
        session.user.user_metadata?.subscription_tier as string | undefined,
        verification.university
      );
    }

    async function initAuth() {
      setIsLoading(true);

      if (configured) {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && mounted) {
          await handleSession(session);
        }

        const { data: authListener } = supabase.auth.onAuthStateChange(
          async (_event, session) => {
            if (!mounted) return;
            await handleSession(session);
          }
        );

        if (mounted) setIsLoading(false);
        return () => {
          authListener?.subscription.unsubscribe();
        };
      } else {
        // Prototype / Demo Mode
        const storedUser = typeof window !== 'undefined' ? localStorage.getItem('skillforge_current_user') : null;
        const targetUserId = storedUser || INITIAL_PROFILES[0].id;
        const fallbackProf = INITIAL_PROFILES.find((p) => p.id === targetUserId) || INITIAL_PROFILES[0];
        
        setUser({ id: fallbackProf.id, email: fallbackProf.college_email || `${fallbackProf.id}@campus.ac.id` });
        setAuthMetadata(null);
        const prof = await dataService.getProfile(fallbackProf.id);
        const resolvedTier = normalizeTier(
          prof?.subscription_tier ?? fallbackProf.subscription_tier ?? 'free'
        );
        setSubscriptionTier(resolvedTier);
        setProfile(prof ? { ...prof, subscription_tier: resolvedTier } : { ...fallbackProf, subscription_tier: resolvedTier });
        setIsLoading(false);
      }
    }

    initAuth();

    return () => {
      mounted = false;
    };
  }, [configured]);

  const signIn = async (email: string, password?: string) => {
    if (configured) {
      if (!password) {
        return { success: false, error: 'Password is required' };
      }
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        return { success: false, error: error.message };
      }
      if (!data.user) {
        return {
          success: false,
          error: 'Could not find an account for those credentials.',
        };
      }
      if (data.user) {
        setUser({ id: data.user.id, email: data.user.email });
        await loadUserProfile(
          data.user.id,
          data.user.email,
          data.user.user_metadata?.subscription_tier as string | undefined
        );
      }
      return { success: true };
    }

    // Demo Mode sign in
    const detectedUniv = resolveUniversityByEmail(email);
    const existing = INITIAL_PROFILES.find(
      (p) => p.full_name.toLowerCase().includes(email.split('@')[0].toLowerCase()) || p.college_email === email
    ) || {
      ...INITIAL_PROFILES[0],
      college_email: email,
      university: detectedUniv || INITIAL_PROFILES[0].university,
      university_id: detectedUniv?.id || INITIAL_PROFILES[0].university_id,
    };

    setUser({ id: existing.id, email });
    setProfile(existing);
    if (typeof window !== 'undefined') {
      localStorage.setItem('skillforge_current_user', existing.id);
    }
    return { success: true };
  };

  const signInWithGoogle = async (redirectPath = '/dashboard') => {
    setOAuthError(null);
    const safeNext =
      redirectPath &&
      redirectPath.startsWith('/') &&
      !redirectPath.startsWith('//') &&
      !redirectPath.includes('\\')
        ? redirectPath
        : '/dashboard';

    if (!configured) {
      return {
        success: false,
        error:
          'Google OAuth requires Supabase configuration. Select a demo campus persona above to test in prototype mode.',
      };
    }

    if (typeof window === 'undefined') {
      return { success: false, error: 'Google OAuth must be started from the browser.' };
    }

    const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: callbackUrl,
        queryParams: {
          prompt: 'select_account',
        },
      },
    });

    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  };

  const sendOtp = async (email: string) => {
    const validation = validateCampusEmail(email);
    if (!validation.isValid) {
      return { success: false, error: validation.error };
    }

    if (configured) {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
        },
      });
      if (error) return { success: false, error: error.message };
      return { success: true };
    }

    // Demo Mode: Mock OTP send
    return { success: true };
  };

  const verifyOtp = async (email: string, token: string) => {
    if (configured) {
      let { data, error } = await supabase.auth.verifyOtp({
        email,
        token,
        type: 'email',
      });
      // Fallback to signup confirmation type if 'email' type does not match new user state
      if (error) {
        const signupRes = await supabase.auth.verifyOtp({
          email,
          token,
          type: 'signup',
        });
        if (!signupRes.error) {
          data = signupRes.data;
          error = null;
        }
      }
      if (error) return { success: false, error: error.message };
      let loadedProfile: Profile | null = null;
      if (data?.user) {
        setUser({ id: data.user.id, email: data.user.email });
        loadedProfile = await loadUserProfile(
          data.user.id,
          data.user.email,
          data.user.user_metadata?.subscription_tier as string | undefined
        );
      }
      return { success: true, profile: loadedProfile };
    }

    // Demo Mode: Any 6 digits works
    const detectedUniv = resolveUniversityByEmail(email);
    const newId = `user-otp-${Date.now()}`;
    const newProf: Profile = {
      id: newId,
      full_name: email.split('@')[0],
      college_email: email,
      university_id: detectedUniv?.id || 'univ-campus',
      university: detectedUniv || undefined,
      major: '',
      cohort_year: new Date().getFullYear(),
      skill_tags: [],
      bio: '',
      portfolio_url: '',
      is_available_for_workmates: true,
      created_at: new Date().toISOString(),
    };
    await dataService.upsertProfile(newProf);
    setUser({ id: newId, email });
    setProfile(newProf);
    if (typeof window !== 'undefined') {
      localStorage.setItem('skillforge_current_user', newId);
    }
    return { success: true, profile: newProf };
  };

  const signUp = async (email: string, password?: string, fullName?: string) => {
    const validation = validateCampusEmail(email);
    if (!validation.isValid) {
      return { success: false, error: validation.error };
    }
    const detectedUniv = validation.university || resolveUniversityByEmail(email);

    if (configured) {
      if (!password) {
        return { success: false, error: 'Password is required' };
      }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
          data: {
            full_name: fullName || '',
            university_id: detectedUniv?.id,
          },
        },
      });
      if (error) {
        return { success: false, error: error.message };
      }
      if (data.user) {
        if (data.session) {
          // Immediately authenticated (Email Confirmation disabled in Supabase)
          setUser({ id: data.user.id, email: data.user.email });
          try {
            const newProf = await dataService.upsertProfile({
              id: data.user.id,
              full_name: fullName || '',
              college_email: email,
              university_id: detectedUniv?.id,
              university: detectedUniv || undefined,
              major: '',
              cohort_year: new Date().getFullYear(),
              skill_tags: [],
              bio: '',
              portfolio_url: '',
              is_available_for_workmates: true,
            });
            setProfile(newProf);
          } catch (profileErr) {
            console.warn('Profile provisioning will occur on first authenticated session:', profileErr);
          }
          return { success: true, requiresVerification: false };
        } else {
          // Email confirmation is required by Supabase settings.
          // DO NOT call setUser! DO NOT call upsertProfile unauthenticated!
          return {
            success: true,
            requiresVerification: true,
            message: 'Account registered! Please enter the 6-digit verification code sent to your email to activate your account.',
          };
        }
      }
      return { success: true, requiresVerification: false };
    }

    // Demo Mode sign up
    const newId = `user-new-${Date.now()}`;
    const newProf: Profile = {
      id: newId,
      full_name: fullName || email.split('@')[0],
      college_email: email,
      university_id: detectedUniv?.id,
      university: detectedUniv || undefined,
      major: '',
      cohort_year: new Date().getFullYear(),
      skill_tags: [],
      bio: '',
      portfolio_url: '',
      is_available_for_workmates: true,
      created_at: new Date().toISOString(),
    };
    await dataService.upsertProfile(newProf);
    setUser({ id: newId, email });
    setProfile(newProf);
    if (typeof window !== 'undefined') {
      localStorage.setItem('skillforge_current_user', newId);
    }
    return { success: true };
  };

  const resetPasswordForEmail = async (email: string) => {
    const trimmed = email.trim();
    if (!trimmed) {
      return { success: false, error: 'Please enter your campus email address first.' };
    }
    if (!configured) {
      return {
        success: false,
        error: 'Password reset requires Supabase configuration. Use a demo persona in prototype mode.',
      };
    }
    const redirectTo =
      typeof window !== 'undefined'
        ? `${window.location.origin}/auth/reset-password`
        : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
      redirectTo,
    });
    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  };

  const refreshProfile = async (): Promise<Profile | null> => {
    if (!user) return null;
    return loadUserProfile(user.id, user.email);
  };

  const signOut = async () => {
    if (configured) {
      await supabase.auth.signOut();
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('skillforge_current_user');
    }
    setUser(null);
    setProfile(null);
    setAuthMetadata(null);
    setOAuthError(null);
    setSubscriptionTier('free');
  };

  const updateProfile = async (data: Partial<Profile>): Promise<Profile> => {
    if (!user) throw new Error('No authenticated user');

    const updated = await dataService.upsertProfile({
      ...data,
      id: user.id,
    });
    const merged: Profile = {
      ...updated,
      avatar_url: updated.avatar_url || '',
      banner_url: updated.banner_url || '',
      subscription_tier: updated.subscription_tier ?? subscriptionTier,
    };
    setProfile(merged);
    return merged;
  };

  const switchDemoUser = async (userId: string) => {
    if (configured) return;
    const prof = await dataService.getProfile(userId);
    if (prof) {
      const resolvedTier = normalizeTier(prof.subscription_tier ?? 'free');
      setSubscriptionTier(resolvedTier);
      setUser({ id: userId, email: prof.college_email || `${userId}@campus.ac.id` });
      setProfile({ ...prof, subscription_tier: resolvedTier });
      if (typeof window !== 'undefined') {
        localStorage.setItem('skillforge_current_user', userId);
      }
    }
  };

  const isAdmin = isAdminEmail(user?.email ?? profile?.college_email);
  const effectiveSubscriptionTier: SubscriptionTier = isAdmin ? 'pro' : subscriptionTier;

  // Determine if profile is incomplete (suppressed during loading to eliminate flicker)
  const needsOnboarding = Boolean(
    !isLoading &&
    !isLoadingProfile &&
    !isAdmin &&
    user &&
    profile &&
    (!profile.full_name || !profile.university_id || !profile.skill_tags || profile.skill_tags.length === 0)
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authMetadata,
        oauthError,
        clearOAuthError,
        isAdmin,
        isLoading,
        isLoadingProfile,
        isConfigured: configured,
        needsOnboarding,
        subscriptionTier: effectiveSubscriptionTier,
        refreshProfile,
        signIn,
        signInWithGoogle,
        signUp,
        sendOtp,
        verifyOtp,
        resetPasswordForEmail,
        signOut,
        updateProfile,
        switchDemoUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
