import { randomBytes } from 'node:crypto';
import { NextResponse, NextRequest } from 'next/server';
import pool from '@/app/lib/db';
import { hashPassword } from '@/app/lib/password';
import { withAuth } from '@/app/lib/auth-middleware';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

interface UserRow extends RowDataPacket {
  name: string;
}

async function resetPasswordHandler(request: NextRequest, user: any) {
  try {
    // Nur Admins dürfen Passwörter zurücksetzen
    if (!user.isAdmin) {
      return NextResponse.json(
        { success: false, message: 'Nur Administratoren können Passwörter zurücksetzen' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { userId } = body ?? {};

    // Validierung
    if (!userId || typeof userId !== 'number') {
      return NextResponse.json(
        { success: false, message: 'Gültige User-ID erforderlich' },
        { status: 400 }
      );
    }

    // Benutzerdaten abrufen um den Namen zu bekommen
    const [userRows] = await pool.query<UserRow[]>(
      'SELECT name FROM user WHERE id = ? LIMIT 1',
      [userId]
    );

    if (userRows.length === 0) {
      return NextResponse.json(
        { success: false, message: 'Benutzer nicht gefunden' },
        { status: 404 }
      );
    }

    const userName = userRows[0].name;

    const temporaryPassword = randomBytes(18).toString('base64url');
    const newPasswordHash = await hashPassword(temporaryPassword);

    // Passwort in Datenbank aktualisieren
    const [result] = await pool.execute<ResultSetHeader>(
      'UPDATE user SET password = ? WHERE id = ?',
      [newPasswordHash, userId]
    );

    if ((result as ResultSetHeader).affectedRows === 0) {
      return NextResponse.json(
        { success: false, message: 'Passwort konnte nicht aktualisiert werden' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true, temporaryPassword,
        message: `Passwort für ${userName} wurde zurückgesetzt`,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Reset Password error:', error);
    return NextResponse.json(
      { success: false, message: 'Serverfehler' },
      { status: 500 }
    );
  }
}

export const POST = withAuth(resetPasswordHandler);
