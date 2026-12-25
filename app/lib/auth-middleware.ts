/**
 * Authentication Middleware für geschützte API Routes
 * 
 * Stellt Helper-Funktionen bereit um API-Endpunkte zu schützen.
 * Nutzt JWT-Authentifizierung aus jwt.ts.
 */

import { NextRequest, NextResponse } from 'next/server';
import { authenticateRequest, JWTPayload } from './jwt';

/**
 * Schützt eine API-Route mit JWT-Authentifizierung
 * 
 * Wrapped eine Route-Handler-Funktion und prüft vor Ausführung
 * ob ein gültiger JWT vorhanden ist.
 * 
 * @param handler - Die zu schützende Route-Handler-Funktion
 * @returns Geschützter Handler der automatisch Auth prüft
 * 
 * @example
 * // In einer API Route:
 * export const GET = withAuth(async (request, user) => {
 *   // user ist garantiert vorhanden und verifiziert
 *   return NextResponse.json({ data: user.userName });
 * });
 */
export function withAuth(
  handler: (request: NextRequest, user: JWTPayload) => Promise<NextResponse>
) {
  return async (request: NextRequest): Promise<NextResponse> => {
    // JWT aus Request extrahieren und verifizieren
    const user = await authenticateRequest(request);

    // Wenn kein gültiger Token: 401 Unauthorized
    if (!user) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Authentifizierung erforderlich',
          message: 'Bitte melden Sie sich an' 
        },
        { status: 401 }
      );
    }

    // Token ist gültig - Handler mit User-Daten ausführen
    return handler(request, user);
  };
}

/**
 * Optionale Authentifizierung für API-Routes
 * 
 * Ähnlich wie withAuth, aber Route wird auch ohne gültigen Token ausgeführt.
 * User-Payload ist dann undefined.
 * 
 * @param handler - Route-Handler der optional Auth nutzt
 * @returns Handler mit optionaler User-Payload
 * 
 * @example
 * export const GET = withOptionalAuth(async (request, user) => {
 *   if (user) {
 *     // Benutzer angemeldet - personalisierte Daten
 *     return NextResponse.json({ greeting: `Hallo ${user.userName}` });
 *   } else {
 *     // Benutzer nicht angemeldet - öffentliche Daten
 *     return NextResponse.json({ greeting: 'Hallo Gast' });
 *   }
 * });
 */
export function withOptionalAuth(
  handler: (
    request: NextRequest,
    user: JWTPayload | null
  ) => Promise<NextResponse>
) {
  return async (request: NextRequest): Promise<NextResponse> => {
    const user = await authenticateRequest(request);
    return handler(request, user);
  };
}

/**
 * Direkter Auth-Check für bestehende Routes
 * 
 * Gibt strukturierte Antwort zurück statt nur null/payload.
 * Nützlich wenn du die Authentifizierung manuell in einer Route prüfen willst.
 * 
 * @param request - NextRequest-Objekt
 * @returns Objekt mit authenticated-Flag und optional user-Daten
 * 
 * @example
 * const auth = await checkAuth(request);
 * if (!auth.authenticated) {
 *   return NextResponse.json({ error: auth.error }, { status: 401 });
 * }
 * // Nutze auth.user
 */
export async function checkAuth(request: NextRequest): Promise<
  | { authenticated: true; user: JWTPayload }
  | { authenticated: false; error: string }
> {
  const user = await authenticateRequest(request);

  if (!user) {
    return {
      authenticated: false,
      error: 'Kein gültiger Authentifizierungs-Token gefunden',
    };
  }

  return {
    authenticated: true,
    user,
  };
}
