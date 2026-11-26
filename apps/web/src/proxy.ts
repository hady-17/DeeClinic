import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// Pages anyone can open without being signed in.
const PUBLIC_PATHS = ['/login', '/forgot-password', '/reset-password'];

// Next 16 "proxy" (formerly middleware): refreshes the session and guards routes.
export async function proxy(request: NextRequest) {
  // Local design review only: show every screen against a fake API, with no login.
  // Never honoured in a production build.
  if (process.env.NODE_ENV !== 'production' && process.env.DESIGN_PREVIEW === '1') {
    return NextResponse.next({ request });
  }

  // Without these the sign-in check cannot run at all. Say which setting is missing instead of
  // failing with a bare "Internal Server Error". They are read when the site is built, so after
  // adding them in Vercel the site must be redeployed.
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    const missing = [!supabaseUrl && 'NEXT_PUBLIC_SUPABASE_URL', !supabaseKey && 'NEXT_PUBLIC_SUPABASE_ANON_KEY'].filter(Boolean);
    return new NextResponse(
      `DeeClinic is not set up yet: ${missing.join(' and ')} ${missing.length > 1 ? 'are' : 'is'} missing.\n\n` +
        `Add ${missing.length > 1 ? 'them' : 'it'} in Vercel (Project > Settings > Environment Variables), then redeploy.`,
      { status: 500, headers: { 'content-type': 'text/plain; charset=utf-8' } },
    );
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    supabaseUrl,
    supabaseKey,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (items) => {
          items.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          items.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path.startsWith(p));
  if (!user && !isPublic) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  // A signed-in person has no reason to see the login form. The reset page stays open,
  // because the emailed link signs the person in before they choose a new password.
  if (user && path.startsWith('/login')) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }
  return response;
}

export const config = {
  // Pages only. /api is left alone: the API checks its own bearer tokens, and the login and
  // password-reset endpoints must be reachable without a session.
  matcher: ['/((?!api/|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
