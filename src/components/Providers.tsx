'use client';

import React from 'react';
import { AuthProvider } from '@/context/AuthContext';
import { MotionProvider } from '@/components/motion/MotionProvider';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { ScrollNavigationHUD } from '@/components/ScrollNavigationHUD';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <MotionProvider>
        <ScrollNavigationHUD />
        <Navbar />
        <main className="sf-route-stage flex-1">{children}</main>
        <Footer />
      </MotionProvider>
    </AuthProvider>
  );
}
