'use client';

import React from 'react';
import { AuthProvider } from '@/context/AuthContext';
import { MotionProvider } from '@/components/motion/MotionProvider';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { SmoothScroll } from '@/components/motion/SmoothScroll';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { SubscriptionProvider } from '@/components/subscription/SubscriptionContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { ScrollNavigationHUD } from '@/components/ScrollNavigationHUD';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <MotionProvider>
        <ThemeProvider>
          <ToastProvider>
            <SubscriptionProvider>
              <SmoothScroll />
              <ScrollNavigationHUD />
              <Navbar />
              <main className="sf-route-stage flex-1">{children}</main>
              <Footer />
            </SubscriptionProvider>
          </ToastProvider>
        </ThemeProvider>
      </MotionProvider>
    </AuthProvider>
  );
}
