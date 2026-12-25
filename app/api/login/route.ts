import { NextResponse } from 'next/server';
import pool from '@/app/lib/db';
import { RowDataPacket } from 'mysql2';
import { verifyPassword } from '@/app/lib/password';
import { createToken } from '@/app/lib/jwt';
import { checkRateLimit, resetRateLimit } from '@/app/lib/rateLimit';

interface User extends RowDataPacket {
  id: number;
  email: string;
  name: string;
  password: string;
}

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();

    // IP-Adresse des Clients für Rate Limiting
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0].trim() ??
      request.headers.get('x-real-ip') ??
      'unknown';
    // Input-Validierung: Prüfen ob beide Felder vorhanden sind
    if (!username || !password) {
      return NextResponse.json({ 
        success: false, 
        message: 'Benutzername und Passwort erforderlich' 
      }, { status: 400 });
    }

    // Typ-Validierung: Sicherstellen dass es sich um Strings handelt
    if (typeof username !== 'string' || typeof password !== 'string') {
      return NextResponse.json({ 
        success: false, 
        message: 'Ungültige Eingabe' 
      }, { status: 400 });
    }

    // Längen-Validierung: Zu lange Eingaben ablehnen
    if (username.length > 50 || password.length > 200) {
      return NextResponse.json({ 
        success: false, 
        message: 'Eingabe zu lang' 
      }, { status: 400 });
    }

    // Username normalisieren (case-insensitive)
    const normalizedUsername = username.toLowerCase();

    // Rate Limiting: kombiniert IP + Username gegen Brute-Force
    const rateLimitKey = `${ip}:${normalizedUsername}`;
    const rateLimitCheck = checkRateLimit(rateLimitKey);
    
    if (!rateLimitCheck.allowed) {
      return NextResponse.json({ 
        success: false, 
        message: `Zu viele Anmeldeversuche. Bitte warten Sie ${rateLimitCheck.blockedSeconds} Sekunden.`,
        blockedSeconds: rateLimitCheck.blockedSeconds
      }, { status: 429 });
    }

    // Case-insensitive Suche mit LOWER() - nur benötigte Spalten abrufen
    const [rows] = await pool.query<User[]>(
      'SELECT id, email, name, password, admin, firstname, lastname FROM user WHERE LOWER(name) = ? LIMIT 1',
      [normalizedUsername]
    );

    // Passwort mit Hash, Salt und Pepper verifizieren
    if (rows.length > 0 && await verifyPassword(password, rows[0].password)) {
      const user = rows[0];
      
      // Bei erfolgreichem Login: Rate-Limit-Zähler zurücksetzen
      resetRateLimit(rateLimitKey);
      
      // JWT erstellen mit Benutzer-Daten
      const token = await createToken({
        userId: user.id,
        userName: user.name,
        email: user.email,
        isAdmin: !!(user as any).admin,
        vorname: user.firstname,
        nachname: user.lastname
      });
      
      const response = NextResponse.json({ 
        success: true, 
        user: { id: user.id, email: user.email, name: user.name, isAdmin: !!(user as any).admin, vorname: user.firstname, nachname: user.lastname }
      });
      
      // JWT als httpOnly Cookie setzen
      // httpOnly: verhindert JavaScript-Zugriff (XSS-Schutz)
      // secure: nur HTTPS in Production
      // sameSite: CSRF-Schutz
      response.cookies.set('auth-token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7, // 7 Tage
        path: '/'
      });
      
      return response;
    } else {
      // Generische Fehlermeldung: Verhindert Username Enumeration
      // Angreifer können nicht erkennen ob Username oder Passwort falsch ist
      return NextResponse.json({ 
        success: false, 
        message: 'Ungültige Anmeldedaten'
      }, { status: 401 });
    }
  } catch (error) {
    console.error('Login error:', error);
    // Keine Details im Produktiv-Modus ausgeben (Information Disclosure vermeiden)
    return NextResponse.json({ 
      success: false, 
      message: 'Serverfehler' 
    }, { status: 500 });
  }
}