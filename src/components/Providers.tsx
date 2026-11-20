'use client';

import React from 'react';
import { AuthProvider } from '@/context/AuthContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { MotionProvider } from '@/components/motion/MotionProvider';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { SubscriptionProvider } from '@/components/subscription/SubscriptionContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SandboxBanner } from '@/components/SandboxBanner';
import { ScrollNavigationHUD } from '@/components/ScrollNavigationHUD';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LanguageProvider>
      <AuthProvider>
        <MotionProvider>
          <ThemeProvider>
            <ToastProvider>
              <SubscriptionProvider>
                <ScrollNavigationHUD />
                <SandboxBanner />
                <Navbar />
                <main className="flex flex-1 flex-col">{children}</main>
                <Footer />
              </SubscriptionProvider>
            </ToastProvider>
          </ThemeProvider>
        </MotionProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
