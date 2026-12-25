
interface RateLimitStore {
  [key: string]: {
    attempts: number;
    blockedUntil?: number;
  };
}

// In-Memory Store für Login-Versuche
// Hinweis: Bei mehreren Server-Instanzen sollte Redis verwendet werden
const store: RateLimitStore = {};

/**
 * Prüft ob ein Login-Versuch erlaubt ist
 * @param identifier - Eindeutiger Identifier (z.B. username)
 * @returns Objekt mit allowed-Status und weiteren Infos
 */
export function checkRateLimit(identifier: string): { 
  allowed: boolean; 
  remainingAttempts?: number;
  blockedSeconds?: number;
} {
  const now = Date.now();
  const record = store[identifier];

  // Prüfen ob User aktuell geblockt ist
  if (record?.blockedUntil && record.blockedUntil > now) {
    const blockedSeconds = Math.ceil((record.blockedUntil - now) / 1000);
    return { allowed: false, blockedSeconds };
  }

  // Block ist abgelaufen -> zurücksetzen
  if (record?.blockedUntil && record.blockedUntil <= now) {
    delete store[identifier];
    return { allowed: true, remainingAttempts: 5 };
  }

  // Ersten Versuch initialisieren
  if (!record) {
    store[identifier] = { attempts: 1 };
    return { allowed: true, remainingAttempts: 4 };
  }

  // Versuchs-Zähler erhöhen
  record.attempts++;

  // Nach 5 Versuchen: 15 Minuten Sperre
  if (record.attempts >= 5) {
    record.blockedUntil = now + 15 * 60 * 1000; // 15 Minuten in Millisekunden
    return { allowed: false, blockedSeconds: 900 };
  }

  return { allowed: true, remainingAttempts: 5 - record.attempts };
}

/**
 * Setzt Rate-Limit-Zähler zurück (z.B. nach erfolgreichem Login)
 * @param identifier - Eindeutiger Identifier
 */
export function resetRateLimit(identifier: string) {
  delete store[identifier];
}

// Cleanup-Job: Entfernt alte Einträge alle 10 Minuten
// Verhindert Memory-Leak bei vielen fehlgeschlagenen Logins
setInterval(() => {
  const now = Date.now();
  Object.keys(store).forEach(key => {
    const record = store[key];
    // Lösche Einträge die seit >1 Minute nicht mehr geblockt sind
    if (record.blockedUntil && record.blockedUntil < now - 60000) {
      delete store[key];
    }
  });
}, 10 * 60 * 1000);