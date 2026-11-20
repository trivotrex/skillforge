import { NextResponse, type NextRequest } from 'next/server';

const SANDBOX_COOKIE = 'sf_sandbox';

const PUBLIC_ASSET_PATTERN =
  /\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|woff2?|ttf|eot|txt|xml|json)$/i;

type NextResponseStatic = typeof NextResponse & {
  next: () => NextResponse;
  redirect: (url: URL | string) => NextResponse;
  rewrite: (url: URL | string) => NextResponse;
};

const NextRes = NextResponse as NextResponseStatic;

function hasSandboxCookie(request: NextRequest): boolean {
  const cookieHeader = request.headers.get('cookie') || '';
  return cookieHeader.split(';').some((part) => part.trim() === `${SANDBOX_COOKIE}=1`);
}

export function proxy(request: NextRequest) {
  const url = new URL(request.url);
  const { pathname } = url;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    PUBLIC_ASSET_PATTERN.test(pathname)
  ) {
    return NextRes.next();
  }

  // Visiting /sandbox (or /sandbox/*) enables sandbox mode via cookie and opens the demo.
  if (pathname === '/sandbox' || pathname.startsWith('/sandbox/')) {
    const targetPath = pathname === '/sandbox' ? '/' : pathname.replace(/^\/sandbox/, '') || '/';
    const redirectUrl = new URL(targetPath, url.origin);
    redirectUrl.search = url.search;
    const response = NextRes.redirect(redirectUrl);
    response.headers.append(
      'Set-Cookie',
      `${SANDBOX_COOKIE}=1; Path=/; Max-Age=86400; SameSite=Lax`
    );
    return response;
  }

  if (pathname === '/locked') {
    return NextRes.next();
  }

  if (!hasSandboxCookie(request)) {
    const rewriteUrl = new URL('/locked', url.origin);
    return NextRes.rewrite(rewriteUrl);
  }

  return NextRes.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
