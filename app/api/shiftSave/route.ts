import pool from '@/app/lib/db';
import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/shiftSave — Speichert eine neue Schicht in der Datenbank
 * 
 * Verantwortlichkeit:
 * - Empfängt Schichtdaten (Datum, Früh-/Spätschicht, Benutzer-IDs, Kommentar)
 * - Speichert die Schicht in der shift-Tabelle
 * - Gibt bei Erfolg Status-Bestätigung zurück
 * - Gibt bei Fehler 500-Status und Fehlermeldung zurück
 * 
 * Request-Body:
 * - date: string (YYYY-MM-DD Format) — Schichtdatum
 * - late: boolean — true für Spätschicht, false für Frühschicht
 * - firstID: number — User-ID für 1. Slot (Einkäufer)
 * - secondID: number — User-ID für 2. Slot
 * - thirdID: number — User-ID für 3. Slot
 * - einarbeitung: boolean — Einarbeitungs-Status
 * - shiftcomment: string — Optionaler Kommentar zur Schicht
 */
export async function POST(request: NextRequest) {
  try {
    // Parse JSON request body
    const body = await request.json();

    // Destructure shift data from request
    const {
      date,
      late,
      firstID,
      secondID,
      thirdID,
      einarbeitung,
      shiftcomment
    } = body;

    // Acquire database connection from pool
    const connection = await pool.getConnection();

    // Insert shift record into database
    await connection.query(
      `
      INSERT INTO shift (date, late, firstID, secondID, thirdID, einarbeitung, shiftcomment)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [date, late, firstID, secondID, thirdID, einarbeitung, shiftcomment]
    );

    // Release database connection back to pool
    connection.release();

    // Return success response
    return NextResponse.json({ status: 'Shift saved' });
  } catch (error) {
    // Log error for debugging
    console.error('Database error:', error);
    // Return error response with 500 status
    return NextResponse.json({ error: 'Database error' }, { status: 500 });
  }
}