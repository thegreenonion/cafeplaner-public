import { NextRequest, NextResponse } from 'next/server';
import pool from '@/app/lib/db';
import { withAuth } from '@/app/lib/auth-middleware';
import { JWTPayload } from '@/app/lib/jwt';

/**
 * API Route: Profil ändern
 * 
 * Erlaubt authentifizierten Benutzern ihre Profildaten zu ändern.
 * Unterstützte Felder: firstname, lastname, email, secondemail
 */
export const POST = withAuth(
  async (request: NextRequest, user: JWTPayload) => {
    try {
      const body = await request.json();
      const { id, field, value } = body ?? {};

      // Validierung der ID
      const userId = id || user.userId;
      if (!userId) {
        return NextResponse.json(
          { success: false, message: 'Benutzer-ID erforderlich' },
          { status: 400 }
        );
      }

      // Validierung des Feldes
      const allowedFields = ['firstname', 'lastname', 'email', 'secondemail', 'pauseStatus'];
      if (!field || !allowedFields.includes(field)) {
        return NextResponse.json(
          { success: false, message: 'Ungültiges Feld' },
          { status: 400 }
        );
      }

      // Validierung des Wertes
      let finalValue = value;
      
      if (field === 'pauseStatus') {
        // pauseStatus sollte eine Zahl sein (0 oder 1)
        const numValue = typeof value === 'number' ? value : parseInt(String(value), 10);
        if (isNaN(numValue) || (numValue !== 0 && numValue !== 1)) {
          return NextResponse.json(
            { success: false, message: 'Pausenstatus muss 0 oder 1 sein' },
            { status: 400 }
          );
        }
        finalValue = numValue;
      } else {
        // Für andere Felder String-Validierung
        if (!value || typeof value !== 'string') {
          return NextResponse.json(
            { success: false, message: 'Wert erforderlich und muss ein String sein' },
            { status: 400 }
          );
        }
        finalValue = String(value).trim();
      }

      const trimmedValue = finalValue;

      // Längenbeschränkungen (nicht für pauseStatus)
      if (field !== 'pauseStatus') {
        if (typeof trimmedValue === 'string' && trimmedValue.length === 0) {
          return NextResponse.json(
            { success: false, message: 'Feld darf nicht leer sein' },
            { status: 400 }
          );
        }

        if (typeof trimmedValue === 'string' && trimmedValue.length > 255) {
          return NextResponse.json(
            { success: false, message: 'Eingabe zu lang (maximal 255 Zeichen)' },
            { status: 400 }
          );
        }
      }

      // E-Mail Validierung wenn email oder secondemail
      if ((field === 'email' || field === 'secondemail') && typeof trimmedValue === 'string' && trimmedValue !== '-') {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(trimmedValue)) {
          return NextResponse.json(
            { success: false, message: 'Ungültige E-Mail-Adresse' },
            { status: 400 }
          );
        }

        // Prüfen ob email bereits existiert (wenn es die hauptemail ist)
        if (field === 'email') {
          const [existing] = await pool.query(
            'SELECT id FROM user WHERE LOWER(email) = ? AND id != ?',
            [trimmedValue.toLowerCase(), userId]
          ) as any;

          if (existing.length > 0) {
            return NextResponse.json(
              { success: false, message: 'Diese E-Mail wird bereits verwendet' },
              { status: 409 }
            );
          }
        }
      }

      // Datenbankabfrage durchführen
      const connection = await pool.getConnection();
      try {
        // Wenn firstname oder lastname geändert wird, auch den Namen aktualisieren
        if (field === 'firstname' || field === 'lastname') {
          // Aktuelle Werte abrufen
          const [currentUser] = await connection.query(
            'SELECT firstname, lastname FROM user WHERE id = ?',
            [userId]
          ) as any;

          if (currentUser.length === 0) {
            connection.release();
            return NextResponse.json(
              { success: false, message: 'Benutzer nicht gefunden' },
              { status: 404 }
            );
          }

          // Neue Werte bestimmen
          const newFirstname = field === 'firstname' ? trimmedValue : currentUser[0].firstname;
          const newLastname = field === 'lastname' ? trimmedValue : currentUser[0].lastname;

          // Neuen Benutzernamen generieren: erster Buchstabe von vorname + nachname, alles klein
          const newName = `${newFirstname.charAt(0)}${newLastname}`.toLowerCase();

          // Beide Felder aktualisieren
          await connection.execute(
            'UPDATE user SET firstname = ?, lastname = ?, name = ? WHERE id = ?',
            [newFirstname, newLastname, newName, userId]
          );
        } else {
          // Andere Felder normal aktualisieren
          const updateQuery = `UPDATE user SET ${field} = ? WHERE id = ?`;
          await connection.execute(updateQuery, [trimmedValue, userId]);
        }
        connection.release();
      } catch (dbError) {
        connection.release();
        throw dbError;
      }

      return NextResponse.json(
        { 
          success: true, 
          message: 'Profil erfolgreich aktualisiert',
          field,
          value: trimmedValue
        },
        { status: 200 }
      );
    } catch (error) {
      console.error('Fehler beim Ändern des Profils:', error);
      return NextResponse.json(
        { success: false, message: 'Fehler beim Ändern des Profils' },
        { status: 500 }
      );
    }
  }
);
