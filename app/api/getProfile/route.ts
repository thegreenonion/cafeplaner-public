import pool from '@/app/lib/db';
import { NextRequest, NextResponse } from 'next/server';

/**
 * API Route: Benutzerprofil abrufen
 *
 * Lädt das Profil eines Benutzers anhand der übergebenen ID.
 * Der passende Datensatz wird aus der Tabelle `user` gelesen
 * und anschließend als JSON-Antwort zurückgegeben.
 *
 * Tritt bei der Verarbeitung ein Fehler auf, antwortet die Route mit Status 500.
 */
export async function POST(request: NextRequest) {
  try {
    const { id } = await request.json();

    // Verbindung zur Datenbank herstellen
    const connection = await pool.getConnection();

    // Benutzer aus der Datenbank abrufen
    const [rows] = await connection.query(`
      SELECT id, name, email, secondemail, firstname, lastname, hasRedCard, metroTrainingCompleted, pauseStatus FROM user
      WHERE id = ?
    `, [id]) as any;

    // Verbindung freigeben
    connection.release();

    console.log('Abgerufenes Benutzerprofil:', rows[0]);

    // Benutzer als JSON zurückgeben
    return NextResponse.json(rows[0]);
  } catch (error) {
    console.error('Fehler beim Abrufen der Benutzer:', error);

    // Fehlerantwort zurückgeben
    return NextResponse.json(
      { error: 'Fehler beim Abrufen der Benutzer' },
      { status: 500 }
    );
  }
}