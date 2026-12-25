import { NextRequest, NextResponse } from 'next/server';
import { authenticateRequest } from '@/app/lib/jwt';

/**
 * API Route: Session-Check
 * 
 * Validiert JWT und gibt Benutzer-Daten zurück.
 * Nutzt JWT-Verifikation statt DB-Abfrage für bessere Performance.
 * 
 * @returns 200 + Benutzerdaten wenn Token gültig
 * @returns 401 wenn kein/ungültiger Token
 */
export async function GET(request: NextRequest) {
  try {
    // JWT aus Cookie extrahieren und verifizieren
    const user = await authenticateRequest(request);
    
    if (!user) {
      return NextResponse.json({ 
        success: false, 
        message: 'Nicht authentifiziert' 
      }, { status: 401 });
    }

    // Token ist gültig - Benutzer-Daten zurückgeben
    // Keine DB-Abfrage nötig, da JWT signiert und vertrauenswürdig ist
    return NextResponse.json({ 
      success: true, 
      user: { 
        id: user.userId, 
        email: user.email, 
        name: user.userName,
        isAdmin: user.isAdmin || false
      }
    });
  } catch (error) {
    console.error('Session-Check Fehler:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Serverfehler' 
    }, { status: 500 });
  }
}
