import pool from '@/app/lib/db';
import { NextRequest, NextResponse } from 'next/server';

/**
 * API Route: Kontaktlisten-Daten
 *
 * Liefert alle benötigten Benutzerdaten für die Kontaktliste.
 * Dazu werden die relevanten Felder aus der Tabelle `user` ausgelesen
 * und als JSON-Antwort an das Frontend zurückgegeben.
 *
 * Bei einem Datenbankfehler antwortet die Route mit Status 500.
 */
export async function GET(request: NextRequest) {
  try {
    // Verbindung zur Datenbank herstellen
    const connection = await pool.getConnection();

    // Benutzer aus der Datenbank abrufen
    const [users] = await connection.query(`
      SELECT id, name, firstname, lastname, email, phone_number, hasRedCard, metroTrainingCompleted, pauseStatus FROM user
    `);

    // Verbindung freigeben
    connection.release();

    // Benutzer als JSON zurückgeben
    return NextResponse.json(users);
  } catch (error) {
    console.error('Fehler beim Abrufen der Benutzer:', error);

    // Fehlerantwort zurückgeben
    return NextResponse.json(
      { error: 'Fehler beim Abrufen der Benutzer' },
      { status: 500 }
    );
  }
}