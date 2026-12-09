'use client';

import { useEffect, useState } from 'react';

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const [isId, setIsId] = useState(false);

  useEffect(() => {
    try {
      setIsId(window.localStorage.getItem('skillforge_language') === 'id');
    } catch {
      // Ignore storage errors inside error boundary
    }
  }, []);

  useEffect(() => {
    console.error('Global error boundary caught:', error);
  }, [error]);

  return (
    <html lang={isId ? 'id' : 'en'}>
      <body
        style={{
          margin: 0,
          minHeight: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          backgroundColor: '#0b0c14',
          color: '#f4f4f8',
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
        }}
      >
        <title>{isId ? 'Terjadi kesalahan | SkillForge' : 'Something went wrong | SkillForge'}</title>
        <div
          style={{
            maxWidth: '460px',
            width: '100%',
            backgroundColor: '#131624',
            border: '1px solid rgba(156, 163, 194, 0.22)',
            borderRadius: '24px',
            padding: '32px',
            textAlign: 'center',
            boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
          }}
        >
          <div
            style={{
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: '#ff5e3a',
            }}
          >
            SkillForge
          </div>
          <h1 style={{ margin: '10px 0 8px', fontSize: '22px', fontWeight: 700 }}>
            {isId ? 'Kesalahan aplikasi tak terduga' : 'Unexpected application error'}
          </h1>
          <p style={{ margin: '0 0 24px', fontSize: '14px', lineHeight: 1.6, color: '#9ca3c2' }}>
            {isId
              ? 'Sesuatu yang tak terduga mengganggu tampilan halaman. Kamu dapat mencoba memuat ulang atau kembali ke beranda.'
              : 'Something unexpected interrupted rendering. You can retry loading or return to the homepage.'}
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => retry()}
              style={{
                cursor: 'pointer',
                border: 'none',
                borderRadius: '12px',
                padding: '10px 18px',
                fontSize: '13px',
                fontWeight: 600,
                backgroundColor: '#d94826',
                color: '#ffffff',
              }}
            >
              {isId ? 'Coba lagi' : 'Try again'}
            </button>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              style={{
                cursor: 'pointer',
                borderRadius: '12px',
                padding: '10px 18px',
                fontSize: '13px',
                fontWeight: 600,
                backgroundColor: '#1d2236',
                color: '#f4f4f8',
                border: '1px solid rgba(156, 163, 194, 0.25)',
              }}
            >
              {isId ? 'Kembali ke beranda' : 'Back to home'}
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
