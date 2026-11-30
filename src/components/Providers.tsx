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
import { ScrollNavigationHUD } from '@/components/ScrollNavigationHUD';
import { IntroProvider } from '@/components/IntroSplash';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LanguageProvider>
      <AuthProvider>
        <MotionProvider>
          <ThemeProvider>
            <ToastProvider>
              <SubscriptionProvider>
                <IntroProvider>
                  <ScrollNavigationHUD />
                  <Navbar />
                  <main className="flex flex-1 flex-col">{children}</main>
                  <Footer />
                </IntroProvider>
              </SubscriptionProvider>
            </ToastProvider>
          </ThemeProvider>
        </MotionProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
