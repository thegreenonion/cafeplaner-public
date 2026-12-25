import { NextRequest, NextResponse } from 'next/server';
import pool from '@/app/lib/db';
import { withAuth } from '@/app/lib/auth-middleware';
import { JWTPayload } from '@/app/lib/jwt';
import { hashPassword, verifyPassword } from '@/app/lib/password';
import { RowDataPacket } from 'mysql2';

interface UserRow extends RowDataPacket {
  password: string;
}

/**
 * API Route: Passwort ändern
 * 
 * Erlaubt authentifizierten Benutzern ihr Passwort zu ändern.
 * Erfordert Verifikation des alten Passworts für Sicherheit.
 */
export const POST = withAuth(
  async (request: NextRequest, user: JWTPayload) => {
    try {
      const body = await request.json();
      const { oldPassword, newPassword } = body ?? {};

      // Validierung der Eingaben
      if (!oldPassword || !newPassword) {
        return NextResponse.json(
          { success: false, message: 'Altes und neues Passwort erforderlich' },
          { status: 400 }
        );
      }

      if (typeof oldPassword !== 'string' || typeof newPassword !== 'string') {
        return NextResponse.json(
          { success: false, message: 'Ungültige Eingaben' },
          { status: 400 }
        );
      }

      // Längenbeschränkungen
      if (oldPassword.length > 200 || newPassword.length > 200) {
        return NextResponse.json(
          { success: false, message: 'Passwort zu lang' },
          { status: 400 }
        );
      }

      // Neues Passwort darf nicht zu kurz sein
      if (newPassword.length < 6) {
        return NextResponse.json(
          { success: false, message: 'Neues Passwort muss mindestens 6 Zeichen lang sein' },
          { status: 400 }
        );
      }

      // Altes und neues Passwort dürfen nicht identisch sein
      if (oldPassword === newPassword) {
        return NextResponse.json(
          { success: false, message: 'Neues Passwort muss sich vom alten unterscheiden' },
          { status: 400 }
        );
      }

      // Aktuelles Passwort aus DB abrufen
      const [userRows] = await pool.query<UserRow[]>(
        'SELECT password FROM user WHERE id = ? LIMIT 1',
        [user.userId]
      );

      if (userRows.length === 0) {
        return NextResponse.json(
          { success: false, message: 'Benutzer nicht gefunden' },
          { status: 404 }
        );
      }

      const currentPasswordHash = userRows[0].password;

      // Altes Passwort verifizieren
      const isPasswordValid = await verifyPassword(oldPassword, currentPasswordHash);
      if (!isPasswordValid) {
        return NextResponse.json(
          { success: false, message: 'Altes Passwort ist falsch' },
          { status: 401 }
        );
      }

      // Neues Passwort hashen
      const newPasswordHash = await hashPassword(newPassword);

      // Passwort in Datenbank aktualisieren
      await pool.execute(
        'UPDATE user SET password = ? WHERE id = ?',
        [newPasswordHash, user.userId]
      );

      return NextResponse.json(
        {
          success: true,
          message: 'Passwort erfolgreich geändert',
        },
        { status: 200 }
      );
    } catch (error) {
      console.error('Fehler beim Ändern des Passworts:', error);
      return NextResponse.json(
        { success: false, message: 'Fehler beim Ändern des Passworts' },
        { status: 500 }
      );
    }
  }
);
