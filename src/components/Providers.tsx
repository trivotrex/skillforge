'use client';

import React from 'react';
import { AuthProvider } from '@/context/AuthContext';
import { MotionProvider } from '@/components/motion/MotionProvider';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { ScrollProgressBar } from '@/components/ScrollProgressBar';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <MotionProvider>
        <ScrollProgressBar />
        <Navbar />
        <main className="sf-route-stage flex-1">{children}</main>
        <Footer />
      </MotionProvider>
    </AuthProvider>
  );
}
