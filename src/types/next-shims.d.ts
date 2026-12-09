// Fallback shims for Next.js internal modules
declare module 'next' {
  export type Metadata = {
    title?: string;
    description?: string;
    [key: string]: any;
  };
  export namespace MetadataRoute {
    export type Robots = {
      rules:
        | {
            userAgent?: string | string[];
            allow?: string | string[];
            disallow?: string | string[];
            crawlDelay?: number;
          }
        | Array<{
            userAgent: string | string[];
            allow?: string | string[];
            disallow?: string | string[];
            crawlDelay?: number;
          }>;
      sitemap?: string | string[];
      host?: string;
    };
    export type Sitemap = Array<{
      url: string;
      lastModified?: string | Date;
      changeFrequency?:
        | 'always'
        | 'hourly'
        | 'daily'
        | 'weekly'
        | 'monthly'
        | 'yearly'
        | 'never';
      priority?: number;
    }>;
    export type Manifest = {
      name?: string;
      short_name?: string;
      description?: string;
      start_url?: string;
      display?: 'fullscreen' | 'standalone' | 'minimal-ui' | 'browser';
      background_color?: string;
      theme_color?: string;
      icons?: Array<{
        src: string;
        sizes?: string;
        type?: string;
      }>;
      [key: string]: any;
    };
  }
  export type NextConfig = {
    turbopack?: any;
    typescript?: {
      ignoreBuildErrors?: boolean;
    };
    [key: string]: any;
  };
  const next: any;
  export default next;
}

declare module 'next/types.js' {
  export type ResolvingMetadata = any;
  export type ResolvingViewport = any;
  export type Metadata = any;
  export type Viewport = any;
}

declare module 'next/server.js' {
  export class NextRequest extends Request {}
  export class NextResponse extends Response {
    static json(body: any, init?: ResponseInit): NextResponse;
  }
}

declare module 'next/server' {
  export class NextRequest extends Request {}
  export class NextResponse extends Response {
    static json(body: any, init?: ResponseInit): NextResponse;
  }
}

declare module 'next/link' {
  import React from 'react';
  export interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
    href: string;
    replace?: boolean;
    scroll?: boolean;
    prefetch?: boolean;
    children?: React.ReactNode;
  }
  const Link: React.ComponentType<LinkProps>;
  export default Link;
}

declare module 'next/navigation' {
  export function useRouter(): {
    push(url: string): void;
    replace(url: string): void;
    back(): void;
    forward(): void;
    refresh(): void;
    prefetch(url: string): void;
  };
  export function usePathname(): string;
  export function useSearchParams(): URLSearchParams;
  export function useParams(): Record<string, string | string[]>;
}

declare module 'next/font/google' {
  export function Geist(options?: any): { variable: string; className: string };
  export function Geist_Mono(options?: any): { variable: string; className: string };
  export function Plus_Jakarta_Sans(options?: any): { variable: string; className: string };
  export function Bricolage_Grotesque(options?: any): { variable: string; className: string };
  export function Instrument_Sans(options?: any): { variable: string; className: string };
  export function Newsreader(options?: any): { variable: string; className: string };
  export function Instrument_Serif(options?: any): { variable: string; className: string };
  export function JetBrains_Mono(options?: any): { variable: string; className: string };
}
