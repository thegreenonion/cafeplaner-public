import pool from '@/app/lib/db';
import { NextRequest, NextResponse } from 'next/server';

/**
 * API Route: Schicht-Eintragung
 * 
 * Trägt einen Benutzer in einen bestimmten Slot einer Schicht ein.
 * Wenn für das Datum/Schichttyp noch kein Eintrag existiert, wird ein neuer erstellt (INSERT).
 * Wenn bereits ein Eintrag existiert, wird der entsprechende Slot aktualisiert (UPDATE).
 * 
 * @param uid - User-ID des einzutragenden Benutzers
 * @param kennzeichnung - Slot-Position: 'first', 'second' oder 'third'
 * @param date - Datum der Schicht (YYYY-MM-DD)
 * @param late - true = Spätschicht, false = Frühschicht
 * 
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      uid,            // User-ID des Benutzers der eingetragen werden soll
      kennzeichnung,  // Slot: 'first', 'second' oder 'third' → wird zu firstID, secondID, thirdID
      date,           // Datum der Schicht
      late            // boolean: Spätschicht (true) oder Frühschicht (false)
    } = body;

    const connection = await pool.getConnection();
    console.log(uid, kennzeichnung, date, late);

    // Prüfen ob für dieses Datum und Schichttyp bereits ein Eintrag existiert
    const response = await connection.query(`SELECT * FROM shift WHERE date = ? AND late = ?`, [date, late]);

    if ((response as any[])[0].length === 0) {
      // Kein Eintrag vorhanden → neuen Schicht-Eintrag erstellen
      await connection.query(`
        INSERT INTO shift (date, late, ${kennzeichnung}ID, einarbeitung, shiftcomment)
        VALUES (?, ?, ?, ?, ?)
        `, [date, late, uid, 0, ""]);
    }
    else {
      // Eintrag existiert → entsprechenden Slot mit User-ID belegen
      await connection.query(`
        UPDATE shift SET ${kennzeichnung}ID = ? WHERE date = ? AND late = ?
        `, [uid, date, late]);
    }

    connection.release();

    return NextResponse.json({ status: 'Eintragung saved' });
  } catch (error) {
    console.error('Database error:', error);
    return NextResponse.json({ error: 'Database error' }, { status: 500 });
  }
}