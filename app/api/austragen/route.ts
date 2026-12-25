import pool from '@/app/lib/db';
import { NextRequest, NextResponse } from 'next/server';

/**
 * API Route: Schicht-Austragung
 * 
 * Entfernt einen Benutzer aus einem bestimmten Slot einer Schicht,
 * indem der entsprechende Slot (firstID/secondID/thirdID) auf NULL gesetzt wird.
 * 
 * @param kennzeichnung - Slot-Position: 'first', 'second' oder 'third'
 * @param date - Datum der Schicht (YYYY-MM-DD)
 * @param late - true = Spätschicht, false = Frühschicht
 * 
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      kennzeichnung,
      date,
      late
    } = body;

    const connection = await pool.getConnection();
    
    // Setze den Slot auf NULL um auszutragen
    await connection.query(`
      UPDATE shift SET ${kennzeichnung}ID = NULL WHERE date = ? AND late = ?
    `, [date, late]);

    connection.release();

    return NextResponse.json({ status: 'Austragung saved' });
  } catch (error) {
    console.error('Database error:', error);
    return NextResponse.json({ error: 'Database error' }, { status: 500 });
  }
}
