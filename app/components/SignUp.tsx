"use client";

import { useState } from "react";

/**
 * SignUpForm Komponente — Formular zur Benutzer-Registrierung
 * Ermöglicht Erstellung neuer Benutzer mit Validierung
 * Optional: Attribut-Selektion für Rote Karte und Metro-Training
 */
export default function SignUpForm() {
  // State für Formular-Eingaben
  const [vorname, setVorname] = useState("");
  const [nachname, setNachname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [hasRedCard, setHasRedCard] = useState(false);
  const [metroTrainingCompleted, setMetroTrainingCompleted] = useState(false);

  // State für Fehler, Erfolg und Ladezustand
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  /**
   * Verarbeitet das Sign-Up-Formular-Submit
   * Generiert Benutzernamen aus Vorname (1. Buchstabe) + Nachname
   * Sendet Registrierungsdaten an /api/signUp
   * Zeigt Erfolgs- oder Fehler-Meldung
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Fehler zurücksetzen bei neuem Versuch
    setError("");
    setSuccess("");
    setLoading(true);

    // Username direkt berechnen statt über async State
    const generatedUsername = `${vorname[0]?.toLowerCase()}${nachname?.toLowerCase()}`;

    try {
      // API-Request mit Credentials
      const response = await fetch("/api/signUp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          name: generatedUsername, // ← direkt den berechneten Wert nutzen
          password,
          hasRedCard,
          metroTrainingCompleted,
          vorname,
          nachname,
        }),
        credentials: "include",
      });
      const data = await response.json();

      if (data.success) {
        setSuccess("Benutzer erfolgreich erstellt");
      } else {
        setError(data.message || "Registrierung fehlgeschlagen");
      }
    } catch (err) {
      // Netzwerkfehler oder Server nicht erreichbar
      setError("Verbindungsfehler. Bitte versuchen Sie es später erneut.");
      console.error("SignUp error:", err);
    } finally {
      // Loading-State immer zurücksetzen
      setLoading(false);
    }
  };

  return (
    <div className="py-4 px-3 md:px-6">
      <div className="max-w-lg mx-auto">
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold mb-2">Neuen Benutzer anlegen</h2>
            <p className="text-gray-600">
              Erstelle einen neuen Benutzer für das System.
            </p>
          </div>

          {/* Fehler- oder Erfolgsanzeige */}
          {error && (
            <div className="bg-red-50 text-red-700 px-4 py-3 rounded-2xl mb-6 text-center">
              <p className="font-medium">{error}</p>
            </div>
          )}

          {success && (
            <div className="bg-green-50 text-green-700 px-4 py-3 rounded-2xl mb-6 text-center">
              <p className="font-medium">{success}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* E-Mail-Feld */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-semibold text-slate-700 mb-2"
              >
                E‑Mail
              </label>
              <input
                id="email"
                type="email"
                placeholder="email@example.com"
                className="w-full px-4 py-3 text-base bg-white border border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-400 outline-none transition"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                autoComplete="email"
                required
                maxLength={100}
              />
            </div>

            <div>
              <label
                htmlFor="vorname"
                className="block text-sm font-semibold text-slate-700 mb-2"
              >
                Vorname
              </label>
              <input
                id="vorname"
                type="text"
                placeholder="Vorname"
                className="w-full px-4 py-3 text-base bg-white border border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-400 outline-none transition"
                value={vorname}
                onChange={(e) => setVorname(e.target.value)}
                disabled={loading}
                autoComplete="given-name"
                required
                maxLength={50}
              />
            </div>

            <div>
              <label
                htmlFor="nachname"
                className="block text-sm font-semibold text-slate-700 mb-2"
              >
                Nachname
              </label>
              <input
                id="nachname"
                type="text"
                placeholder="Nachname"
                className="w-full px-4 py-3 text-base bg-white border border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-400 outline-none transition"
                value={nachname}
                onChange={(e) => setNachname(e.target.value)}
                disabled={loading}
                autoComplete="family-name"
                required
                maxLength={50}
              />
            </div>

            <div>
              <p className="block text-sm font-semibold text-slate-700 mb-2">
                Benutzername: {vorname[0]?.toLowerCase()}
                {nachname?.toLowerCase()}
              </p>
            </div>

            {/* Passwort-Feld */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-semibold text-slate-700 mb-2"
              >
                Passwort
              </label>
              <input
                id="password"
                type="password"
                placeholder="Sicheres Passwort"
                className="w-full px-4 py-3 text-base bg-white border border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-400 outline-none transition"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                autoComplete="new-password"
                required
                maxLength={200}
              />
              <p className="text-xs text-slate-500 mt-2">
                Mindestens 8 Zeichen empfohlen.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:gap-6 gap-3">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  className="w-4 h-4"
                  checked={hasRedCard}
                  onChange={(e) => setHasRedCard(e.target.checked)}
                  disabled={loading}
                />
                <span className="text-sm text-slate-700">Hat Rote Karte</span>
              </label>

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  className="w-4 h-4"
                  checked={metroTrainingCompleted}
                  onChange={(e) => setMetroTrainingCompleted(e.target.checked)}
                  disabled={loading}
                />
                <span className="text-sm text-slate-700">
                  Metro Training abgeschlossen
                </span>
              </label>
            </div>

            {/* Submit-Button */}
            <div className="pt-4">
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold py-3 rounded-2xl transition shadow-md disabled:opacity-60"
              >
                {loading ? "Erstelle..." : "Benutzer erstellen"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
