'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase, isSupabaseConfigured, dataService } from '@/lib/supabaseClient';
import { Profile, SubscriptionTier } from '@/types/database';
import { INITIAL_PROFILES } from '@/lib/initialData';
import { resolveUniversityByEmail, validateCampusEmail } from '@/lib/universities';
import {
  normalizeTier,
  subscriptionStorageKeyFor,
} from '@/lib/subscription';

interface AuthContextType {
  user: { id: string; email?: string } | null;
  profile: Profile | null;
  isLoading: boolean;
  isLoadingProfile: boolean;
  isConfigured: boolean;
  needsOnboarding: boolean;
  subscriptionTier: SubscriptionTier;
  upgradeSubscription: (tier: SubscriptionTier) => Promise<void>;
  refreshProfile: () => Promise<Profile | null>;
  signIn: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, password?: string, fullName?: string) => Promise<{ success: boolean; error?: string; requiresVerification?: boolean; message?: string }>;
  sendOtp: (email: string) => Promise<{ success: boolean; error?: string }>;
  verifyOtp: (email: string, token: string) => Promise<{ success: boolean; error?: string; profile?: Profile | null }>;
  signOut: () => Promise<void>;
  updateProfile: (data: Partial<Profile>) => Promise<Profile>;
  switchDemoUser: (userId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [subscriptionTier, setSubscriptionTier] = useState<SubscriptionTier>('free');
  const configured = isSupabaseConfigured();

  const readLocalMedia = (userId: string): { avatar_url?: string; banner_url?: string } | null => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(`skillforge_profile_media_${userId}`);
      return raw ? (JSON.parse(raw) as { avatar_url?: string; banner_url?: string }) : null;
    } catch {
      return null;
    }
  };

  const writeLocalMedia = (userId: string, media: { avatar_url?: string; banner_url?: string }) => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(`skillforge_profile_media_${userId}`, JSON.stringify(media));
    } catch {
      // Ignore storage quota errors cleanly.
    }
  };

  const readLocalTier = (userId: string): SubscriptionTier | null => {
    if (typeof window === 'undefined') return null;
    if (process.env.NEXT_PUBLIC_ENABLE_DEMO_TIER_SWITCH !== 'true') return null;
    try {
      const raw = window.localStorage.getItem(subscriptionStorageKeyFor(userId));
      return raw ? normalizeTier(raw) : null;
    } catch {
      return null;
    }
  };

  const loadUserProfile = async (
    userId: string,
    email?: string,
    metadataTier?: string | null
  ): Promise<Profile | null> => {
    try {
      setIsLoadingProfile(true);
      let prof = await dataService.getProfile(userId);
      if (!prof && email) {
        // Auto-provision profile with detected university
        const detectedUniv = resolveUniversityByEmail(email);
        prof = await dataService.upsertProfile({
          id: userId,
          college_email: email,
          full_name: email.split('@')[0],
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

      // Local tier (written by the instant demo switch) wins so tier changes
      // work before the SQL migration and without a reload.
      const resolvedTier = normalizeTier(
        readLocalTier(userId) ?? prof?.subscription_tier ?? metadataTier ?? 'free'
      );
      const localMedia = readLocalMedia(userId);
      if (prof) {
        prof = {
          ...prof,
          avatar_url: prof.avatar_url || localMedia?.avatar_url || '',
          banner_url: prof.banner_url || localMedia?.banner_url || '',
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

    async function initAuth() {
      setIsLoading(true);

      if (configured) {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && mounted) {
          setUser({ id: session.user.id, email: session.user.email });
          await loadUserProfile(
            session.user.id,
            session.user.email,
            session.user.user_metadata?.subscription_tier as string | undefined
          );
        }

        const { data: authListener } = supabase.auth.onAuthStateChange(
          async (_event, session) => {
            if (!mounted) return;
            if (session?.user) {
              setUser({ id: session.user.id, email: session.user.email });
              await loadUserProfile(
                session.user.id,
                session.user.email,
                session.user.user_metadata?.subscription_tier as string | undefined
              );
            } else {
              setUser(null);
              setProfile(null);
            }
          }
        );

        setIsLoading(false);
        return () => {
          authListener?.subscription.unsubscribe();
        };
      } else {
        // Prototype / Demo Mode
        const storedUser = typeof window !== 'undefined' ? localStorage.getItem('skillforge_current_user') : null;
        const targetUserId = storedUser || INITIAL_PROFILES[0].id;
        const fallbackProf = INITIAL_PROFILES.find((p) => p.id === targetUserId) || INITIAL_PROFILES[0];
        
        setUser({ id: fallbackProf.id, email: fallbackProf.college_email || `${fallbackProf.id}@campus.ac.id` });
        const prof = await dataService.getProfile(fallbackProf.id);
        const resolvedTier = normalizeTier(
          readLocalTier(fallbackProf.id) ?? prof?.subscription_tier ?? fallbackProf.subscription_tier ?? 'free'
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
    // Auth bootstrap intentionally runs once per configuration change; profile
    // loading is a stable, idempotent helper in this provider.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      // Check if user already exists (Supabase returns empty identities array or null user)
      if (!data.user || (data.user.identities && data.user.identities.length === 0)) {
        return {
          success: false,
          error: 'This email is already registered! Please switch to the Sign In tab and log in with your password.',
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

  const upgradeSubscription = async (tier: SubscriptionTier): Promise<void> => {
    const safeTier = normalizeTier(tier);
    const demoEnabled = process.env.NEXT_PUBLIC_ENABLE_DEMO_TIER_SWITCH === 'true';

    if (configured && !demoEnabled) {
      throw new Error('Plan changes are processed through the BAYAR GG QRIS checkout.');
    }
    if (!user) return;

    if (configured && demoEnabled) {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('Sesi login tidak ditemukan. Silakan masuk kembali.');
      }
      const response = await fetch('/api/subscription/demo', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tier: safeTier }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.error || 'Demo tier switch failed.');
      }
    } else if (!configured) {
      await dataService.updateSubscriptionTier(user.id, safeTier);
    }

    setSubscriptionTier(safeTier);
    setProfile((current) => (current ? { ...current, subscription_tier: safeTier } : current));

    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(subscriptionStorageKeyFor(user.id), safeTier);
      } catch {
        // Storage can be unavailable in private windows.
      }
    }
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
    setSubscriptionTier('free');
  };

  const updateProfile = async (data: Partial<Profile>): Promise<Profile> => {
    if (!user) throw new Error('No authenticated user');
    const hasAvatarUpdate = Object.prototype.hasOwnProperty.call(data, 'avatar_url');
    const hasBannerUpdate = Object.prototype.hasOwnProperty.call(data, 'banner_url');
    const nextAvatar = hasAvatarUpdate ? (data.avatar_url ?? '') : (profile?.avatar_url ?? '');
    const nextBanner = hasBannerUpdate ? (data.banner_url ?? '') : (profile?.banner_url ?? '');

    if (hasAvatarUpdate || hasBannerUpdate) {
      writeLocalMedia(user.id, { avatar_url: nextAvatar, banner_url: nextBanner });
    }

    const updated = await dataService.upsertProfile({
      ...data,
      ...(hasAvatarUpdate ? { avatar_url: nextAvatar } : {}),
      ...(hasBannerUpdate ? { banner_url: nextBanner } : {}),
      id: user.id,
    });
    // A schema without optional columns must not wipe locally saved media or tier state.
    const merged: Profile = {
      ...updated,
      avatar_url: hasAvatarUpdate ? nextAvatar : (updated.avatar_url || nextAvatar || ''),
      banner_url: hasBannerUpdate ? nextBanner : (updated.banner_url || nextBanner || ''),
      subscription_tier: updated.subscription_tier ?? subscriptionTier,
    };
    setProfile(merged);
    return merged;
  };

  const switchDemoUser = async (userId: string) => {
    if (configured) return;
    const prof = await dataService.getProfile(userId);
    if (prof) {
      const resolvedTier = normalizeTier(
        readLocalTier(userId) ?? prof.subscription_tier ?? 'free'
      );
      setSubscriptionTier(resolvedTier);
      setUser({ id: userId, email: prof.college_email || `${userId}@campus.ac.id` });
      setProfile({ ...prof, subscription_tier: resolvedTier });
      if (typeof window !== 'undefined') {
        localStorage.setItem('skillforge_current_user', userId);
      }
    }
  };

  // Determine if profile is incomplete (suppressed during loading to eliminate flicker)
  const needsOnboarding = Boolean(
    !isLoading &&
    !isLoadingProfile &&
    user &&
    profile &&
    (!profile.full_name || !profile.university_id || !profile.skill_tags || profile.skill_tags.length === 0)
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isLoading,
        isLoadingProfile,
        isConfigured: configured,
        needsOnboarding,
        subscriptionTier,
        upgradeSubscription,
        refreshProfile,
        signIn,
        signUp,
        sendOtp,
        verifyOtp,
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
