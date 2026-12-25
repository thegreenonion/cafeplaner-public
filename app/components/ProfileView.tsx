"use client";

import React, { useEffect, useState } from "react";

/**
 * ProfileRaw Type — Beliebiges Profil-Objekt aus der API-Response
 */
type ProfileRaw = Record<string, any>;

/**
 * EditField Interface — Daten für das Bearbeiten eines Profilfeldes
 */
interface EditField {
  field: string;
  value: string;
}

/**
 * ProfileView Komponente — Benutzer-Profil-Anzeige und -Bearbeitung
 * Zeigt persönliche Daten, Authentifizierungsmethoden und Passwort-Änderung
 */
export default function ProfileView() {
  // ===== STATE-VARIABLEN - PROFIL LADEN =====
  // Loading and error state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Profile data from API
  const [profile, setProfile] = useState<ProfileRaw | null>(null);
  
  // ===== STATE-VARIABLEN - FELD-BEARBEITUNG =====
  // Field being edited and its value
  const [editingField, setEditingField] = useState<EditField | null>(null);
  // Edit operation state
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editSuccess, setEditSuccess] = useState<string | null>(null);
  
  // ===== STATE-VARIABLEN - PAUSE-STATUS =====
  // Loading state for pause toggle operation
  const [pauseToggleLoading, setPauseToggleLoading] = useState(false);
  
  // ===== STATE-VARIABLEN - PASSWORT-ÄNDERUNG =====
  // Password change modal visibility
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  // Password input data
  const [passwordData, setPasswordData] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  // Password operation state
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  // ===== INITIALES LADEN =====
  /** Laden des Profils beim ersten Render mit Session-Check */
  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        const sessionRes = await fetch("/api/check-session");
        if (!sessionRes.ok) {
          if (mounted) setError("Nicht angemeldet");
          return;
        }

        const sessionJson = await sessionRes.json();
        if (!sessionJson?.success || !sessionJson.user?.id) {
          if (mounted) setError("Nicht angemeldet");
          return;
        }

        const id = sessionJson.user.id;

        const profileRes = await fetch("/api/getProfile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id }),
        });

        if (!profileRes.ok) {
          if (mounted) setError("Profil konnte nicht geladen werden");
          return;
        }

        const profileJson = await profileRes.json();
        if (mounted) setProfile(profileJson);
      } catch (e) {
        console.error(e);
        if (mounted) setError("Fehler beim Laden des Profils");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) return <div>Lade Profil…</div>;
  if (error) return <div>{error}</div>;
  if (!profile) return <div>Kein Profil gefunden</div>;

  /**
   * Öffnet das Modal zur Bearbeitung eines Profilfeldes
   * Setzt den aktuellen Wert des Feldes in den Edit-State
   * 
   * @param field Feldname (firstname, lastname, email, secondemail)
   */
  const handleEditClick = (field: string) => {
    const fieldMap: Record<string, string> = {
      firstname: "firstname",
      lastname: "lastname",
      email: "email",
      secondemail: "secondemail",
    };
    setEditingField({ field: fieldMap[field], value: profile[fieldMap[field]] || "" });
    setEditError(null);
    setEditSuccess(null);
  };

  /**
   * Togglet den Pause-Status des Benutzers (0 <-> 1)
   * Sendet an /api/changeProfile und aktualisiert Profil-State
   */
  const handlePauseStatusToggle = async () => {
    setPauseToggleLoading(true);
    try {
      const currentPauseStatus = profile.pauseStatus;
      const newPauseStatus = currentPauseStatus === 1 ? 0 : 1;

      const response = await fetch("/api/changeProfile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: profile.id || (profile as any)?.userId,
          field: "pauseStatus",
          value: newPauseStatus,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setProfile({
          ...profile,
          pauseStatus: newPauseStatus,
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setPauseToggleLoading(false);
    }
  };

  /**
   * Speichert die Änderung eines Profilfeldes
   * Validiert dass Feld nicht leer ist
   * Sendet an /api/changeProfile und aktualisiert Name falls firstname/lastname geändert
   */
  const handleEditSubmit = async () => {
    if (!editingField || !editingField.value.trim()) {
      setEditError("Feld darf nicht leer sein");
      return;
    }

    setEditLoading(true);
    setEditError(null);
    setEditSuccess(null);

    try {
      const response = await fetch("/api/changeProfile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: profile.id || (profile as any)?.userId,
          field: editingField.field,
          value: editingField.value.trim(),
        }),
      });

      const data = await response.json();

      if (data.success) {
        // Aktualisiere das Profil
        const updatedProfile = {
          ...profile,
          [editingField.field]: editingField.value.trim(),
        };

        // Wenn firstname oder lastname geändert wird, aktualisiere auch den Namen
        if (editingField.field === 'firstname' || editingField.field === 'lastname') {
          const newFirstname = editingField.field === 'firstname' ? editingField.value.trim() : (profile.firstname || '');
          const newLastname = editingField.field === 'lastname' ? editingField.value.trim() : (profile.lastname || '');
          updatedProfile.name = `${newFirstname.charAt(0)}${newLastname}`.toLowerCase();
        }

        setProfile(updatedProfile);
        setEditingField(null);
      } else {
        setEditError(data.message || "Fehler beim Speichern");
      }
    } catch (e) {
      console.error(e);
      setEditError("Fehler beim Speichern des Feldes");
    } finally {
      setEditLoading(false);
    }
  };

  /**
   * Ändert das Passwort des Benutzers
   * Validiert: altes Passwort vorhanden, neues Passwort mindestens 6 Zeichen,
   * Passwort-Bestätigung stimmt, neues ≠ altes Passwort
   * Sendet an /api/changePassword und zeigt Bestätigung
   */
  const handleChangePassword = async () => {
    setPasswordError(null);
    setPasswordSuccess(null);

    // Validierung
    if (!passwordData.oldPassword) {
      setPasswordError("Altes Passwort erforderlich");
      return;
    }

    if (!passwordData.newPassword) {
      setPasswordError("Neues Passwort erforderlich");
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setPasswordError("Neues Passwort muss mindestens 6 Zeichen lang sein");
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError("Passwörter stimmen nicht überein");
      return;
    }

    if (passwordData.oldPassword === passwordData.newPassword) {
      setPasswordError("Neues Passwort darf nicht gleich dem alten sein");
      return;
    }

    setPasswordLoading(true);

    try {
      const response = await fetch("/api/changePassword", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          oldPassword: passwordData.oldPassword,
          newPassword: passwordData.newPassword,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setPasswordSuccess("Passwort erfolgreich geändert");
        setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' });
        setTimeout(() => {
          setShowPasswordModal(false);
          setPasswordSuccess(null);
        }, 2000);
      } else {
        setPasswordError(data.message || "Fehler beim Ändern des Passworts");
      }
    } catch (e) {
      console.error(e);
      setPasswordError("Fehler beim Ändern des Passworts");
    } finally {
      setPasswordLoading(false);
    }
  };

  /**
   * Holt einen String-Wert aus dem Profil
   * Prüft mehrere Keys nacheinander und gibt den ersten gültigen Name zurück
   * Gibt "-" zurück wenn nichts gefunden
   * 
   * @param keys Schlüsselnamen zum Prüfen
   * @returns Wert oder "-"
   */
  const getString = (...keys: string[]) => {
    for (const k of keys) {
      const v = profile[k];
      if (v === undefined || v === null) continue;
      const s = String(v).trim();
      if (s.length === 0 || s.toLowerCase() === "null") continue;
      return s;
    }
    return "-";
  };

  /**
   * Konvertiert einen Boolesch-Wert im Profil zu "Ja"/"Nein"
   * Prüft mehrere Keys nacheinander und gibt die erste gültige Antwort zurück
   * Gibt "-" zurück wenn nichts gefunden
   * 
   * @param keys Schlüsselnamen zum Prüfen
   * @returns "Ja", "Nein" oder "-"
   */
  const boolText = (...keys: string[]) => {
    for (const k of keys) {
      const v = profile[k];
      if (v === undefined || v === null) continue;
      if (typeof v === "boolean") return v ? "Ja" : "Nein";
      if (typeof v === "number") return v === 1 ? "Ja" : "Nein";
      const s = String(v).trim().toLowerCase();
      if (s === "1" || s === "true" || s === "yes" || s === "ja") return "Ja";
      if (s === "0" || s === "false" || s === "no" || s === "nein") return "Nein";
    }
    return "-";
  };

  return (
    <div className="py-4 px-3 md:px-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2">👤 Mein Profil</h2>
        <p className="text-gray-600">Übersicht deiner Profilinformationen</p>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Persönliche Daten */}
          <div>
            <div className="mb-5">
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Vorname
              </label>
              <div className="flex items-center justify-between">
                <p className="text-base text-gray-900 font-medium">
                  {getString("firstname")}
                </p>
                <button
                  onClick={() => handleEditClick("firstname")}
                  className="ml-2 px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition"
                >
                  ✏️ Bearbeiten
                </button>
              </div>
            </div>

            <div className="mb-5">
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Nachname
              </label>
              <div className="flex items-center justify-between">
                <p className="text-base text-gray-900 font-medium">
                  {getString("lastname")}
                </p>
                <button
                  onClick={() => handleEditClick("lastname")}
                  className="ml-2 px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition"
                >
                  ✏️ Bearbeiten
                </button>
              </div>
            </div>

            <div className="mb-5">
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Benutzername
              </label>
              <div className="flex items-center justify-between">
                <p className="text-base text-gray-900 font-medium">
                  {getString("name")}
                </p>
              </div>
            </div>
          </div>

          {/* Kontakt & Status */}
          <div>
            <div className="mb-5">
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                E-Mail
              </label>
              <div className="flex items-center justify-between">
                <p className="text-base text-gray-900 font-medium break-all">
                  {getString("email")}
                </p>
                <button
                  onClick={() => handleEditClick("email")}
                  className="ml-2 px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition whitespace-nowrap"
                >
                  ✏️ Bearbeiten
                </button>
              </div>
            </div>

            <div className="mb-5">
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Zweite E-Mail
              </label>
              <div className="flex items-center justify-between">
                <p className="text-base text-gray-900 font-medium break-all">
                  {getString("secondemail")}
                </p>
                <button
                  onClick={() => handleEditClick("secondemail")}
                  className="ml-2 px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition whitespace-nowrap"
                >
                  ✏️ Bearbeiten
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Qualifikationen & Status */}
        <div className="mt-8 pt-6 border-t border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Qualifikationen & Status
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-blue-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 mb-2">Rote Karte</p>
              <p className="text-lg font-bold text-blue-600">
                {boolText("hasRedCard")}
              </p>
            </div>

            <div className="bg-green-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 mb-2">Metro Training</p>
              <p className="text-lg font-bold text-green-600">
                {boolText("metroTrainingCompleted")}
              </p>
            </div>

            <div className="bg-amber-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 mb-2">Pausenstatus</p>
              <div className="flex items-center justify-between">
                <p className="text-lg font-bold text-amber-600">
                  {boolText("pauseStatus")}
                </p>
                <button
                  onClick={handlePauseStatusToggle}
                  disabled={pauseToggleLoading}
                  className="ml-2 px-3 py-1 text-sm bg-amber-100 text-amber-700 rounded-lg hover:bg-amber-200 transition disabled:opacity-50"
                >
                  {pauseToggleLoading ? "Wird geändert..." : "Umschalten"}
                </button>
              </div>
            </div>
          </div>

          {/* Passwort-Bereich */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Sicherheit
            </h3>
            <div className="bg-red-50 rounded-lg p-4">
              <p className="text-sm text-gray-600 mb-3">Passwort ändern</p>
              <button
                onClick={() => {
                  setShowPasswordModal(true);
                  setPasswordError(null);
                  setPasswordSuccess(null);
                  setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' });
                }}
                className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                🔐 Passwort ändern
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {editingField && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
            <h3 className="text-xl font-bold mb-4">
              {editingField.field === "firstname" && "Vorname bearbeiten"}
              {editingField.field === "lastname" && "Nachname bearbeiten"}
              {editingField.field === "email" && "E-Mail bearbeiten"}
              {editingField.field === "secondemail" && "Zweite E-Mail bearbeiten"}
            </h3>

            {editError && (
              <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
                {editError}
              </div>
            )}

            {editSuccess && (
              <div className="bg-green-50 text-green-700 px-4 py-3 rounded-lg mb-4 text-sm">
                {editSuccess}
              </div>
            )}

            <input
              type={editingField.field.includes("email") ? "email" : "text"}
              value={editingField.value}
              onChange={(e) =>
                setEditingField({ ...editingField, value: e.target.value })
              }
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-400 outline-none transition mb-4"
              placeholder={
                editingField.field === "firstname"
                  ? "Vorname"
                  : editingField.field === "lastname"
                  ? "Nachname"
                  : editingField.field === "email"
                  ? "E-Mail"
                  : "Zweite E-Mail"
              }
              autoFocus
            />

            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setEditingField(null)}
                disabled={editLoading}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition disabled:opacity-50"
              >
                Abbrechen
              </button>
              <button
                onClick={handleEditSubmit}
                disabled={editLoading}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
              >
                {editLoading ? "Speichert..." : "Speichern"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Passwort ändern Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
            <h3 className="text-xl font-bold mb-4">🔐 Passwort ändern</h3>

            {passwordError && (
              <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
                {passwordError}
              </div>
            )}

            {passwordSuccess && (
              <div className="bg-green-50 text-green-700 px-4 py-3 rounded-lg mb-4 text-sm">
                {passwordSuccess}
              </div>
            )}

            <input
              type="password"
              placeholder="Altes Passwort"
              value={passwordData.oldPassword}
              onChange={(e) =>
                setPasswordData({ ...passwordData, oldPassword: e.target.value })
              }
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-red-400 outline-none transition mb-3"
              disabled={passwordLoading}
            />

            <input
              type="password"
              placeholder="Neues Passwort"
              value={passwordData.newPassword}
              onChange={(e) =>
                setPasswordData({ ...passwordData, newPassword: e.target.value })
              }
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-red-400 outline-none transition mb-3"
              disabled={passwordLoading}
            />

            <input
              type="password"
              placeholder="Neues Passwort wiederholen"
              value={passwordData.confirmPassword}
              onChange={(e) =>
                setPasswordData({ ...passwordData, confirmPassword: e.target.value })
              }
              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-red-400 outline-none transition mb-4"
              disabled={passwordLoading}
            />

            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowPasswordModal(false)}
                disabled={passwordLoading}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition disabled:opacity-50"
              >
                Abbrechen
              </button>
              <button
                onClick={handleChangePassword}
                disabled={passwordLoading}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition disabled:opacity-50"
              >
                {passwordLoading ? "Wird geändert..." : "Passwort ändern"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}