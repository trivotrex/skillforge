import React from 'react';
import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Bricolage_Grotesque, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import '@/components/ui/SwipeToast.css';
import '@/components/ui/BranchedMenu.css';
import './light-theme.css';
import { Providers } from '@/components/Providers';
import { CANONICAL_SITE_URL, buildSocialMetadata } from '@/lib/seo';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-bricolage',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains',
  display: 'swap',
});

const DEFAULT_SOCIAL_METADATA = buildSocialMetadata({
  title: 'SkillForge — Find Campus Committees, Organizations & Competition Teams',
  description:
    'Behind every great campus event is its crew. Discover kepanitiaan, UKM/organizations, hackathons, and student projects across Indonesian universities by real skill match.',
  path: '/',
  imagePath: '/og-preview.png?v=3',
  imageAlt: 'SkillForge — Behind every great campus event is its crew',
});

export const metadata: Metadata = {
  metadataBase: new URL(CANONICAL_SITE_URL),
  ...DEFAULT_SOCIAL_METADATA,
  icons: {
    icon: [
      { url: '/icon-light.svg?v=4', type: 'image/svg+xml', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark.svg?v=4', type: 'image/svg+xml', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg?v=4', type: 'image/svg+xml' },
      { url: '/favicon.ico?v=4', sizes: 'any' },
    ],
    shortcut: '/favicon.ico?v=4',
    apple: '/apple-icon.png?v=4',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover' as const,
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
      className={`${plusJakarta.variable} ${bricolage.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var q=new URLSearchParams(location.search).get('theme');var t=q==='light'||q==='dark'?q:localStorage.getItem('skillforge_theme');var mode=t==='dark'?'dark':'light';document.documentElement.dataset.theme=mode;var href=mode==='dark'?'/icon-dark.svg?v=4':'/icon-light.svg?v=4';var el=document.querySelector('link[data-sf-favicon]');if(!el){el=document.createElement('link');el.rel='icon';el.type='image/svg+xml';el.setAttribute('data-sf-favicon','true');document.head.appendChild(el);}el.href=href;}catch(e){document.documentElement.dataset.theme='light';}})();",
          }}
        />
      </head>
      <body className="min-h-dvh flex flex-col overflow-x-clip bg-sf-canvas text-sf-foreground font-sans">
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
