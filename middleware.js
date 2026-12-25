import { NextResponse } from 'next/server';

const APEX_HOST = 'cresoa.com.ng';
const WWW_HOST = 'www.cresoa.com.ng';
const APP_HOST = 'app.cresoa.com.ng';

// Paths that belong to the APP (app.cresoa.com.ng)
const APP_PATHS = [
  '/login',
  '/signup',
  '/setup',
  '/onboarding',
  '/splash',
  '/dashboard',
  '/forgot-password',
  '/reset-password',
  '/accept-beta',
  '/accept-invite',
  '/beta',
  '/payments-setup',
];

// Paths that belong to MARKETING (cresoa.com.ng)
const MARKETING_PATHS = [
  '/pricing',
  '/faq',
  '/printing',
  '/repairs',
  '/fashion',
  '/blog',
  '/terms',
  '/privacy',
  '/waitlist',
];

function matches(pathname, paths) {
  return paths.some(p => pathname === p || pathname.startsWith(p + '/'));
}

export function middleware(request) {
  const host = (request.headers.get('host') || '').toLowerCase();
  const { pathname } = request.nextUrl;

  // CORS preflight for API routes (Capacitor WebView origin is https://localhost)
  if (request.method === 'OPTIONS' && pathname.startsWith('/api/')) {
    return new NextResponse(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': 'https://localhost',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
        'Access-Control-Allow-Headers': 'Authorization,Content-Type',
        'Access-Control-Max-Age': '86400',
      },
    });
  }

  // Skip API routes (non-OPTIONS) and static assets
  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/images/') ||
    pathname.startsWith('/favicon') ||
    /\.[a-z0-9]{2,5}$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  // www → apex (canonical marketing domain)
  if (host === WWW_HOST) {
    const url = request.nextUrl.clone();
    url.host = APEX_HOST;
    url.protocol = 'https:';
    return NextResponse.redirect(url, 301);
  }

  // Marketing domain → redirect app routes to app subdomain
  if (host === APEX_HOST && matches(pathname, APP_PATHS)) {
    const url = request.nextUrl.clone();
    url.host = APP_HOST;
    url.protocol = 'https:';
    return NextResponse.redirect(url, 301);
  }

  // App domain → redirect marketing routes to apex
  if (host === APP_HOST) {
    if (pathname === '/' || matches(pathname, MARKETING_PATHS)) {
      const url = request.nextUrl.clone();
      url.host = APEX_HOST;
      url.protocol = 'https:';
      return NextResponse.redirect(url, 301);
    }
  }

  // workers.dev, preview URLs → pass through
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon\\.ico|images).*)'],
};
