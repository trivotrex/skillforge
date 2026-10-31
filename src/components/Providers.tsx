'use client';

import React from 'react';
import { AuthProvider } from '@/context/AuthContext';
import { Navbar } from '@/components/Navbar';
import { ScrollProgressBar } from '@/components/ScrollProgressBar';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <ScrollProgressBar />
      <Navbar />
      <main className="sf-route-stage flex-1">{children}</main>
    </AuthProvider>
  );
}
