import { NextRequest, NextResponse } from 'next/server';
import pool from '@/app/lib/db';
import { withAuth } from '@/app/lib/auth-middleware';
import { JWTPayload } from '@/app/lib/jwt';

/**
 * API Route: Benutzerattribute ändern
 * 
 * Erlaubt Admins Benutzerattribute wie hasRedCard und metroTrainingCompleted
 * auf true zu setzen.
 */
export const POST = withAuth(
  async (request: NextRequest, user: JWTPayload) => {
    try {
      // Nur Admins dürfen Benutzerattribute ändern
      if (!user.isAdmin) {
        return NextResponse.json(
          { success: false, message: 'Nur Administratoren können Benutzerattribute ändern' },
          { status: 403 }
        );
      }

      const body = await request.json();
      const { userId, attribute } = body ?? {};

      // Validierung
      if (!userId || typeof userId !== 'number') {
        return NextResponse.json(
          { success: false, message: 'Gültige User-ID erforderlich' },
          { status: 400 }
        );
      }

      // Nur diese Attribute dürfen auf true gesetzt werden
      const allowedAttributes = ['hasRedCard', 'metroTrainingCompleted'];
      if (!attribute || !allowedAttributes.includes(attribute)) {
        return NextResponse.json(
          { success: false, message: 'Ungültiges Attribut' },
          { status: 400 }
        );
      }

      // Benutzer existiert und Attribut prüfen
      const [userRows] = await pool.query(
        `SELECT ${attribute} FROM user WHERE id = ? LIMIT 1`,
        [userId]
      ) as any;

      if (userRows.length === 0) {
        return NextResponse.json(
          { success: false, message: 'Benutzer nicht gefunden' },
          { status: 404 }
        );
      }

      // Wenn das Attribut bereits true ist, nicht nötig zu updaten
      if (userRows[0][attribute] === 1 || userRows[0][attribute] === true) {
        return NextResponse.json(
          { success: false, message: 'Attribut ist bereits aktiviert' },
          { status: 400 }
        );
      }

      // Attribut auf true setzen
      const updateQuery = `UPDATE user SET ${attribute} = 1 WHERE id = ?`;
      await pool.execute(updateQuery, [userId]);

      return NextResponse.json(
        {
          success: true,
          message: `${attribute} erfolgreich aktiviert`,
          attribute,
          value: true
        },
        { status: 200 }
      );
    } catch (error) {
      console.error('Fehler beim Ändern des Benutzerattributs:', error);
      return NextResponse.json(
        { success: false, message: 'Fehler beim Ändern des Benutzerattributs' },
        { status: 500 }
      );
    }
  }
);
