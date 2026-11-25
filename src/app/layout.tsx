import React from 'react';
import type { Metadata } from 'next';
import { Instrument_Sans, Newsreader, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import '@/components/ui/SwipeToast.css';
import '@/components/ui/BranchedMenu.css';
import './light-theme.css';
import { Providers } from '@/components/Providers';

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-instrument-sans',
  display: 'swap',
});

const newsreader = Newsreader({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal'],
  variable: '--font-display',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SkillForge — Build your campus squad',
  description:
    'Find your campus squad for hackathons, student startups, UKM clubs, and capstone research. Pitch roles, match by real skills, and unlock squad chat.',
  icons: {
    icon: [
      { url: '/icon.svg?v=3', type: 'image/svg+xml' },
      { url: '/favicon.ico?v=3', sizes: 'any' },
    ],
    shortcut: '/favicon.ico?v=3',
    apple: '/apple-icon.png?v=3',
  },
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
      className={`${instrumentSans.variable} ${newsreader.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var q=new URLSearchParams(location.search).get('theme');var t=q==='light'||q==='dark'?q:localStorage.getItem('skillforge_theme');document.documentElement.dataset.theme=t==='dark'?'dark':'light';}catch(e){document.documentElement.dataset.theme='light';}})();",
          }}
        />
      </head>
      <body className="min-h-full flex flex-col overflow-x-clip bg-sf-canvas text-sf-foreground font-sans">
        <Providers>{children}</Providers>
        {/* Warm text selection is set with a plain style to keep the palette literal. */}
        <style
          dangerouslySetInnerHTML={{
            __html:
              '::selection{background:rgba(217,72,38,0.22);color:inherit;}',
          }}
        />
      </body>
    </html>
  );
}
