import React from 'react';
import type { Metadata } from 'next';
import './globals.css';
import 'lenis/dist/lenis.css';
import '@/components/CircularCarousel.css';
import '@/components/ui/SwipeToast.css';
import '@/components/ui/BranchedMenu.css';
import './light-theme.css';
import { Providers } from '@/components/Providers';

export const metadata: Metadata = {
  title: 'SkillForge — Campus Skill-Matching & Project Recruitment',
  description:
    'Internal campus talent portal matching university students and organizations for student projects, UKM committees, and campus events.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className="h-full antialiased"
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Urbanist:wght@400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var t=localStorage.getItem('skillforge_theme');document.documentElement.dataset.theme=t==='dark'?'dark':'light';}catch(e){document.documentElement.dataset.theme='light';}})();",
          }}
        />
      </head>
      <body className="min-h-full flex flex-col overflow-x-clip bg-sf-canvas text-sf-foreground font-sans selection:bg-emerald-200/60 selection:text-emerald-950">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
