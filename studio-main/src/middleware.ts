
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs';

// Lista de rotas públicas que não precisam de autenticação
const publicRoutes = ['/', '/login', '/register', '/auth/callback'];

export async function middleware(req: NextRequest) {
  const res = NextResponse.next();
  const pathname = req.nextUrl.pathname;
  
  // Verificar primeiro se é uma rota pública para evitar chamadas desnecessárias ao Supabase
  const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route));
  
  // Se for uma rota pública que não é de autenticação, retornar imediatamente
  if (isPublicRoute && pathname !== '/login' && pathname !== '/register') {
    return res;
  }
  
  // Create a Supabase client configured to use cookies
  const supabase = createMiddlewareClient({ req, res });
  
  // Refresh session if expired - required for Server Components
  const { data: { session } } = await supabase.auth.getSession();

  // Se não houver sessão e estiver tentando acessar rota protegida, redirecionar para login
  if (!session && !isPublicRoute) {
    const redirectUrl = new URL('/login', req.url);
    return NextResponse.redirect(redirectUrl);
  }

  // Se houver sessão e estiver tentando acessar rota de autenticação, redirecionar para dashboard
  if (session && (pathname === '/login' || pathname === '/register')) {
    const redirectUrl = new URL('/dashboard', req.url);
    return NextResponse.redirect(redirectUrl);
  }

  return res;
}

export const config = {
  // Matcher ignoring `/_next/` and `/api/`
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
