'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const { isId } = useLanguage();
  useEffect(() => {
    console.error('Route error boundary caught:', error);
  }, [error]);

  return (
    <div className="flex min-h-[calc(100dvh-10rem)] items-center justify-center bg-[var(--bg-canvas)] px-4 py-16">
      <div className="w-full max-w-lg rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center shadow-xl sm:p-10">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/35 bg-rose-500/12 text-[var(--sf-maroon)]">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          {isId ? 'Terjadi kesalahan' : 'Something went wrong'}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          {isId
            ? 'Kami mengalami masalah tak terduga saat memuat halaman ini. Coba muat ulang bagian ini atau kembali ke beranda.'
            : 'We hit an unexpected issue while loading this page. Try refreshing the segment or return home.'}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="sf-btn-primary inline-flex cursor-pointer items-center gap-2 text-xs"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            {isId ? 'Coba lagi' : 'Try again'}
          </button>
          <Link href="/" className="sf-btn-secondary inline-flex items-center gap-2 text-xs">
            <Home className="h-4 w-4" aria-hidden="true" />
            {isId ? 'Kembali ke beranda' : 'Back to home'}
          </Link>
        </div>
      </div>
    </div>
  );
}
