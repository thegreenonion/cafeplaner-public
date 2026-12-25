import { withAuth } from '@/app/lib/auth-middleware';
import { NextResponse } from 'next/server';
import pool from '@/app/lib/db';
import { hashPassword } from '@/app/lib/password';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

interface ExistingUser extends RowDataPacket {
  id: number;
}

export const POST = withAuth(async (request, user) => {
  if (!user.isAdmin) return NextResponse.json({success:false, message:'Nur Admins'}, {status:403});
  try {
    const body = await request.json();
    const {
      email,
      name,
      password,
      hasRedCard,
      metroTrainingCompleted,
      vorname,
      nachname,
    } = body ?? {};

    // Basis-Validierung
    if (!email || !name || !password) {
      return NextResponse.json({ success: false, message: 'Email, Name und Passwort erforderlich' }, { status: 400 });
    }

    if (typeof email !== 'string' || typeof name !== 'string' || typeof password !== 'string') {
      return NextResponse.json({ success: false, message: 'Ungültige Eingaben' }, { status: 400 });
    }

    if (email.length > 100 || name.length > 50 || password.length > 200) {
      return NextResponse.json({ success: false, message: 'Eingabe zu lang' }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase();
    const normalizedName = name.toLowerCase();

    // Auf vorhandenen Benutzer prüfen (by email OR name)
    const [existing] = await pool.query<ExistingUser[]>(
      'SELECT id FROM user WHERE LOWER(email) = ? OR LOWER(name) = ? LIMIT 1',
      [normalizedEmail, normalizedName]
    );

    if (existing.length > 0) {
      return NextResponse.json({ success: false, message: 'Benutzer mit Email oder Namen existiert bereits' }, { status: 409 });
    }

    // Passwort hashen
    const passwordHash = await hashPassword(password);

    // Insert neuer Benutzer
    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO user (email, name, password, hasRedCard, metroTrainingCompleted, pauseStatus, admin, firstname, lastname) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [normalizedEmail, name, passwordHash, hasRedCard ? 1 : 0, metroTrainingCompleted ? 1 : 0, 0, 0, vorname, nachname]
    );

    const insertId = (result as ResultSetHeader).insertId;

    return NextResponse.json(
      { success: true, user: { id: insertId, email: normalizedEmail, name, vorname, nachname } },
      { status: 201 }
    );
  } catch (error) {
    console.error('SignUp error:', error);
    return NextResponse.json({ success: false, message: 'Serverfehler' }, { status: 500 });
  }
});
