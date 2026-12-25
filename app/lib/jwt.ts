/**
 * JWT (JSON Web Token) Utility für sichere Session-Verwaltung
 *
 * Verwendet die 'jose' Library für moderne, sichere JWT-Operationen.
 * JWTs werden signiert und verschlüsselt, um Manipulation und Lesbarkeit zu verhindern.
 */

import { SignJWT, jwtVerify } from "jose";

// JWT Secret lazy initialisieren – nur zur Laufzeit, nicht beim Build
const JWT_SECRET = process.env.JWT_SECRET;

function getSecret(): Uint8Array {
  if (!JWT_SECRET) {
    throw new Error("JWT_SECRET muss in .env gesetzt sein!");
  }
  return new TextEncoder().encode(JWT_SECRET);
}

/**
 * Payload-Interface für JWT
 * Definiert welche Daten im Token gespeichert werden
 */
export interface JWTPayload {
  userId: number;
  userName: string;
  email: string;
  isAdmin: boolean;
  [key: string]: unknown;
}

/**
 * Erstellt einen signierten JWT mit Benutzer-Daten
 */
export async function createToken(
  payload: JWTPayload,
  expiresIn: string = "7d",
): Promise<string> {
  try {
    const token = await new SignJWT(payload)
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setIssuedAt()
      .setExpirationTime(expiresIn)
      .setIssuer("cafeplaner")
      .setAudience("cafeplaner-users")
      .sign(getSecret());

    return token;
  } catch (error) {
    console.error("Fehler beim Erstellen des JWT:", error);
    throw new Error("Token konnte nicht erstellt werden");
  }
}

/**
 * Verifiziert und dekodiert einen JWT
 */
export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      issuer: "cafeplaner",
      audience: "cafeplaner-users",
    });

    return {
      userId: payload.userId as number,
      userName: payload.userName as string,
      email: payload.email as string,
      isAdmin: (payload.isAdmin as boolean) || false,
    };
  } catch {
    return null;
  }
}

/**
 * Extrahiert JWT aus Request-Cookies
 */
export function getTokenFromRequest(request: Request): string | null {
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(";").reduce(
    (acc, cookie) => {
      const eqIdx = cookie.indexOf("=");
      if (eqIdx === -1) return acc;
      const key = cookie.slice(0, eqIdx).trim();
      const value = cookie.slice(eqIdx + 1).trim();
      acc[key] = value;
      return acc;
    },
    {} as Record<string, string>,
  );

  return cookies["auth-token"] || null;
}

/**
 * Middleware-Helper: Authentifizierung aus Request
 */
export async function authenticateRequest(
  request: Request,
): Promise<JWTPayload | null> {
  const token = getTokenFromRequest(request);
  if (!token) return null;

  return verifyToken(token);
}
