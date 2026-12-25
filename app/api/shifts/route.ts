import pool from '@/app/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/app/lib/auth-middleware';

/**
 * API Route: Schichten abrufen
 * 
 * Geschützte Route, brauch gültigen JWT.
 * Gibt alle Schichten mit zugeordneten Mitarbeiter-Namen zurück.
 */
export const GET = withAuth(async (request: NextRequest, user) => {
  try {
    const connection = await pool.getConnection();
    
    // Query to get shifts with user names
    const [shifts] = await connection.query(`
      SELECT 
        s.id,
        DATE(s.date) as date,
        s.late,
        CONCAT(u1.firstname, ' ', u1.lastname) as firstName,
        CONCAT(u2.firstname, ' ', u2.lastname) as secondName,
        CONCAT(u3.firstname, ' ', u3.lastname) as thirdName,
        s.firstID as firstUserId,
        s.secondID as secondUserId,
        s.thirdID as thirdUserId,
        s.einarbeitung,
        s.shiftcomment
      FROM shift s
      LEFT JOIN user u1 ON s.firstID = u1.id
      LEFT JOIN user u2 ON s.secondID = u2.id
      LEFT JOIN user u3 ON s.thirdID = u3.id
      ORDER BY s.date
    `);
    
    connection.release();
    
    // Formatieren der Schicht-Daten für die Antwort
    // Namen werden separat zurückgegeben, um die Slot-Zuordnung zu erhalten
    const formattedShifts = (shifts as any[]).map((shift) => {
      return {
        id: shift.id,
        date: shift.date,
        firstName: shift.firstName || null,
        secondName: shift.secondName || null,
        thirdName: shift.thirdName || null,
        firstUserId: shift.firstUserId || null,
        secondUserId: shift.secondUserId || null,
        thirdUserId: shift.thirdUserId || null,
        late: shift.late,
        einarbeitung: shift.einarbeitung,
        shiftcomment: shift.shiftcomment
      };
    });
    
    return NextResponse.json(formattedShifts);
  } catch (error) {
    console.error('Database error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch shifts' },
      { status: 500 }
    );
  }
});