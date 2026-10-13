'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase, isSupabaseConfigured, dataService } from '@/lib/supabaseClient';
import { Profile } from '@/types/database';
import { INITIAL_PROFILES } from '@/lib/initialData';

interface AuthContextType {
  user: { id: string; email?: string } | null;
  profile: Profile | null;
  isLoading: boolean;
  isConfigured: boolean;
  needsOnboarding: boolean;
  signIn: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, password?: string, fullName?: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  updateProfile: (data: Partial<Profile>) => Promise<Profile>;
  switchDemoUser: (userId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const configured = isSupabaseConfigured();

  const loadUserProfile = async (userId: string) => {
    try {
      const prof = await dataService.getProfile(userId);
      setProfile(prof);
    } catch (err) {
      console.error('Failed to load user profile', err);
    }
  };

  useEffect(() => {
    let mounted = true;

    async function initAuth() {
      setIsLoading(true);

      if (configured) {
        // Real Supabase session
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && mounted) {
          setUser({ id: session.user.id, email: session.user.email });
          await loadUserProfile(session.user.id);
        }

        const { data: authListener } = supabase.auth.onAuthStateChange(
          async (_event, session) => {
            if (!mounted) return;
            if (session?.user) {
              setUser({ id: session.user.id, email: session.user.email });
              await loadUserProfile(session.user.id);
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
        // Default to first demo profile (Adrian Pratama)
        const storedUser = typeof window !== 'undefined' ? localStorage.getItem('skillforge_current_user') : null;
        const targetUserId = storedUser || INITIAL_PROFILES[0].id;
        
        setUser({ id: targetUserId, email: `${targetUserId}@campus.ac.id` });
        const prof = await dataService.getProfile(targetUserId);
        setProfile(prof);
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
      if (data.user) {
        setUser({ id: data.user.id, email: data.user.email });
        await loadUserProfile(data.user.id);
      }
      return { success: true };
    }

    // Demo Mode sign in
    const existing = INITIAL_PROFILES.find(
      (p) => p.full_name.toLowerCase().includes(email.split('@')[0].toLowerCase())
    ) || INITIAL_PROFILES[0];

    setUser({ id: existing.id, email });
    setProfile(existing);
    if (typeof window !== 'undefined') {
      localStorage.setItem('skillforge_current_user', existing.id);
    }
    return { success: true };
  };

  const signUp = async (email: string, password?: string, fullName?: string) => {
    if (configured) {
      if (!password) {
        return { success: false, error: 'Password is required' };
      }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName || '',
          },
        },
      });
      if (error) {
        return { success: false, error: error.message };
      }
      if (data.user) {
        setUser({ id: data.user.id, email: data.user.email });
        // Create initial empty profile
        const newProf = await dataService.upsertProfile({
          id: data.user.id,
          full_name: fullName || '',
          major: '',
          cohort_year: new Date().getFullYear(),
          skill_tags: [],
          bio: '',
          portfolio_url: '',
        });
        setProfile(newProf);
      }
      return { success: true };
    }

    // Demo Mode sign up
    const newId = `user-new-${Date.now()}`;
    const newProf: Profile = {
      id: newId,
      full_name: fullName || email.split('@')[0],
      major: '',
      cohort_year: new Date().getFullYear(),
      skill_tags: [],
      bio: '',
      portfolio_url: '',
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

  const signOut = async () => {
    if (configured) {
      await supabase.auth.signOut();
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('skillforge_current_user');
    }
    setUser(null);
    setProfile(null);
  };

  const updateProfile = async (data: Partial<Profile>): Promise<Profile> => {
    if (!user) throw new Error('No authenticated user');
    const updated = await dataService.upsertProfile({
      ...data,
      id: user.id,
    });
    setProfile(updated);
    return updated;
  };

  const switchDemoUser = async (userId: string) => {
    if (configured) return;
    setUser({ id: userId, email: `${userId}@campus.ac.id` });
    if (typeof window !== 'undefined') {
      localStorage.setItem('skillforge_current_user', userId);
    }
    const prof = await dataService.getProfile(userId);
    setProfile(prof);
  };

  // Determine if profile is incomplete
  const needsOnboarding = Boolean(
    user && (!profile?.full_name || !profile?.major || !profile?.skill_tags || profile.skill_tags.length === 0)
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isLoading,
        isConfigured: configured,
        needsOnboarding,
        signIn,
        signUp,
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
