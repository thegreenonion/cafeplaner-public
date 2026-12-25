import pool from '@/app/lib/db';
import { NextRequest, NextResponse } from 'next/server';

/**
 * API Route: Benutzerliste
 *
 * Gibt eine kompakte Übersicht aller Benutzer zurück.
 * Die Route liest grundlegende Profildaten aus der Tabelle `user`
 * und stellt sie als JSON fuer Uebersichten oder Auswahllisten bereit.
 *
 * Im Fehlerfall wird eine JSON-Antwort mit Status 500 zurueckgegeben.
 */
export async function GET(request: NextRequest) {
  try {
    // Verbindung zur Datenbank herstellen
    const connection = await pool.getConnection();

    // Benutzer aus der Datenbank abrufen
    const [users] = await connection.query(`
      SELECT id, name, firstname, lastname, email FROM user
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