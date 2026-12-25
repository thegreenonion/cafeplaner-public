import { NextResponse } from 'next/server';

/**
 * API Route: Logout
 * 
 * Löscht das JWT-Cookie um den Benutzer abzumelden.
 * Bei JWT gibt es kein serverseitiges Session-Management,
 * daher genügt das Löschen des Cookies.
 */
export async function POST() {
  const response = NextResponse.json({ success: true });
  
  // JWT-Cookie löschen (maxAge: 0)
  response.cookies.set('auth-token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0,
    path: '/'
  });
  
  return response;
}
