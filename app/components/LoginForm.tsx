"use client";

import { useState } from "react";

/**
 * LoginFormProps Interface — Properties für die Login-Form-Komponente
 */
interface LoginFormProps {
  onLogin: (username: string, isAdmin?: boolean) => void;
}

/**
 * LoginForm Komponente — Login-Formular mit Rate-Limiting und Error-Handling
 * Zeigt Fehler und verbleibende Login-Versuche an
 * Blockiert Account nach 5 fehlgeschlagenen Versuchen
 */
export default function LoginForm({ onLogin }: LoginFormProps) {
  // ===== STATE-VARIABLEN =====
  // Form input state
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  
  // Error and loading state
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  
  // Rate limiting feedback state
  const [remainingAttempts, setRemainingAttempts] = useState<number | null>(null);

  /**
   * Behandelt Login-Formular-Submit
   * Sendet Credentials an Backend und verarbeitet Response
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Fehler zurücksetzen bei neuem Versuch
    setError("");
    setLoading(true);

    try {
      // API-Request mit Credentials
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
        credentials: 'include' // Wichtig: Ermöglicht Cookie-Handling (JWT)
      });

      const data = await response.json();

      // Erfolgreicher Login
      if (data.success) {
        onLogin(data.user.name, data.user.isAdmin);
        setRemainingAttempts(null); // Reset der Versuchs-Anzeige
      } 
      // Fehlgeschlagener Login
      else {
        setError(data.message || "Login fehlgeschlagen");
        
        // Verbleibende Versuche anzeigen (falls vom Backend geliefert)
        if (data.remainingAttempts !== undefined) {
          setRemainingAttempts(data.remainingAttempts);
        }
        
        // Bei Rate-Limit-Block: Spezielle Behandlung
        if (data.blockedSeconds) {
          setRemainingAttempts(0); // Keine Versuche mehr übrig
        }
      }
    } catch (err) {
      // Netzwerkfehler oder Server nicht erreichbar
      setError("Verbindungsfehler. Bitte versuchen Sie es später erneut.");
      console.error('Login error:', err);
    } finally {
      // Loading-State immer zurücksetzen
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-blue-600 px-4 overflow-auto">
      <div className="w-full max-w-sm">
        <div className="bg-white/95 backdrop-blur rounded-3xl shadow-xl p-8">
          {/* Login-Überschrift */}
          <h2 className="text-4xl font-bold text-center mb-10 tracking-tight">Login</h2>
          
          {/* Fehler-Anzeige mit verbleibenden Versuchen */}
          {error && (
            <div className="bg-red-50 text-red-700 px-4 py-3 rounded-2xl mb-6 text-center">
              <p className="font-medium">{error}</p>
              
              {/* Verbleibende Versuche anzeigen (nur wenn > 0) */}
              {remainingAttempts !== null && remainingAttempts > 0 && (
                <p className="text-sm mt-2 text-red-600">
                  Noch {remainingAttempts} Versuch{remainingAttempts !== 1 ? 'e' : ''} übrig
                </p>
              )}
              
              {/* Warnung bei letztem Versuch */}
              {remainingAttempts === 1 && (
                <p className="text-xs mt-1 font-semibold text-red-700">
                  ⚠️ Nach dem nächsten Fehlversuch wird Ihr Account für 15 Minuten gesperrt
                </p>
              )}
              
              {/* Account gesperrt */}
              {remainingAttempts === 0 && (
                <p className="text-xs mt-1 font-semibold text-red-700">
                  🔒 Account vorübergehend gesperrt
                </p>
              )}
            </div>
          )}

          {/* Login-Formular */}
          <form onSubmit={handleSubmit} className="space-y-5">
            
            {/* Benutzername-Feld */}
            <div>
              <label htmlFor="username" className="block text-lg font-medium mb-3">
                Benutzername
              </label>
              <input
                id="username"
                type="text"
                placeholder="Benutzername"
                className="w-full px-5 py-4 text-xl bg-gray-50 border border-gray-300 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
                autoComplete="username" // Browser-Autofill-Unterstützung
                required // HTML5-Validierung
                maxLength={50} // Client-seitige Längen-Validierung
              />
            </div>

            {/* Passwort-Feld */}
            <div>
              <label htmlFor="password" className="block text-lg font-medium mb-3">
                Passwort
              </label>
              <input
                id="password"
                type="password"
                placeholder="Passwort"
                className="w-full px-5 py-4 text-xl bg-gray-50 border border-gray-300 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                autoComplete="current-password" // Browser-Autofill-Unterstützung
                required // HTML5-Validierung
                maxLength={200} // Client-seitige Längen-Validierung
              />
            </div>

            {/* Submit-Button */}
            <button 
              type="submit"
              disabled={loading || remainingAttempts === 0} // Deaktiviert bei Loading oder Rate-Limit
              className="w-full bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-semibold py-4 text-xl rounded-full transition duration-150 mt-10 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-blue-600 disabled:active:scale-100"
            >
              {/* Dynamischer Button-Text basierend auf State */}
              {loading 
                ? 'Lädt...' 
                : remainingAttempts === 0 
                  ? 'Gesperrt' 
                  : 'Anmelden'
              }
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}