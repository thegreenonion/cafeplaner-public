import pool from '@/app/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/app/lib/auth-middleware';

/**
 * API Route: Schicht-Kommentar speichern
 * 
 * Geschützte Route, braucht gültigen JWT.
 * Speichert oder aktualisiert den Kommentar für eine Schicht.
 */
export const POST = withAuth(async (request: NextRequest, user) => {
  try {
    const { date, late, comment } = await request.json();

    // Validierung
    if (!date || late === undefined) {
      return NextResponse.json(
        { error: 'Date and late status are required' },
        { status: 400 }
      );
    }

    const connection = await pool.getConnection();
    
    // Update oder Insert: Kommentar für die Schicht speichern
    await connection.query(
      `UPDATE shift 
       SET shiftcomment = ? 
       WHERE date = ? AND late = ?`,
      [comment || null, date, late ? 1 : 0]
    );
    
    connection.release();
    
    return NextResponse.json({ 
      success: true,
      message: 'Kommentar gespeichert' 
    });
  } catch (error) {
    console.error('Database error:', error);
    return NextResponse.json(
      { error: 'Failed to save comment' },
      { status: 500 }
    );
  }
});
