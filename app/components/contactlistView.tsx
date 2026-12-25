"use client";

import { useState, useEffect } from "react";
import EmailComposer from "./EmailWriting";

/**
 * User Interface — Struktur einer Benutzer aus der Kontaktliste
 */
interface User {
  id: number;
  name: string;
  firstname: string;
  lastname: string;
  email: string;
  phone_number: string;
  hasRedCard: boolean;
  metroTrainingCompleted: boolean;
  pauseStatus: boolean;
}

/**
 * CurrentUser Interface — Informationen über den aktuellen Benutzer
 */
interface CurrentUser {
  isAdmin: boolean;
}

export default function ContactListView() {
  // ===== STATE-VARIABLEN =====
  /** Liste aller Benutzer aus der Kontaktliste */
  const [users, setUsers] = useState<User[]>([]);
  /** Loading-Status beim Abrufen der Benutzerliste */
  const [loading, setLoading] = useState<boolean>(true);
  /** Fehler-Text falls beim Laden etwas schiefgeht */
  const [error, setError] = useState<string | null>(null);
  /** ID des aktuell expandierten Benutzer-Details (oder null) */
  const [expandedUserId, setExpandedUserId] = useState<number | null>(null);
  /** E-Mail des ausgewählten Empfängers für E-Mail-Komposition */
  const [selectedRecipientEmail, setSelectedRecipientEmail] = useState<string | null>(null);
  /** Informationen des aktuellen Benutzers (z.B. Admin-Status) */
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  /** Nachricht von erfolgreichen oder fehlgeschlagenen Operationen */
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  /** Loading-Status für Benutzer-Attribut-Updates (hasRedCard, metroTraining) */
  const [attributeLoading, setAttributeLoading] = useState<{ [key: string]: boolean }>({});

  // ===== INITIALES LADEN =====
  /** Laden der Kontaktliste und Session-Info beim ersten Render */
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Kontaktliste abrufen
        const contactResponse = await fetch("/api/request-contactlist_information");
        if (!contactResponse.ok) {
          throw new Error("Fehler beim Abrufen der Kontaktliste");
        }
        const contactData = await contactResponse.json();
        setUsers(contactData);

        // Aktuellen Benutzer prüfen (aus Session)
        try {
          const sessionResponse = await fetch("/api/check-session");
          if (sessionResponse.ok) {
            const sessionData = await sessionResponse.json();
            setCurrentUser({
              isAdmin: sessionData.user?.isAdmin || false,
            });
          } else {
            setCurrentUser({ isAdmin: false });
          }
        } catch (err) {
          // Session-Abruf kann fehlschlagen, wenn nicht angemeldet
          setCurrentUser({ isAdmin: false });
        }
      } catch (err: any) {
        setError(err.message || "Ein unbekannter Fehler ist aufgetreten");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  /**
   * Öffnet/schließt den Detail-Bereich eines Benutzers
   * 
   * @param userId ID des Benutzers zu togglen
   */
  const toggleDetails = (userId: number) => {
    setExpandedUserId((prev) => (prev === userId ? null : userId));
  };

  /**
   * Setzt das Passwort eines Benutzers zurück (nur Admin)
   * Sendet an /api/resetPasswort und zeigt Bestätigung
   * 
   * @param userId ID des Benutzers
   * @param userName Name des Benutzers für die Meldung
   */
  const handleResetPassword = async (userId: number, userName: string) => {
    try {
      const response = await fetch("/api/resetPasswort", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId }),
      });

      const data = await response.json();

      if (response.ok) {
        window.prompt(`Neues Startpasswort für ${userName} kopieren und sicher weitergeben`, data.temporaryPassword);
        setResetMessage(`✓ Passwort für ${userName} wurde zurückgesetzt`);
        // Nachricht nach 3 Sekunden ausblenden
        setTimeout(() => setResetMessage(null), 3000);
      } else {
        setResetMessage(`✗ Fehler: ${data.message}`);
        setTimeout(() => setResetMessage(null), 3000);
      }
    } catch (err: any) {
      setResetMessage(`✗ Ein Fehler ist aufgetreten`);
      setTimeout(() => setResetMessage(null), 3000);
    }
  };

  /**
   * Aktiviert ein Benutzer-Attribut (z.B. Rote Karte, Metro-Training)
   * Sendet an /api/changeUserAttributes und aktualisiert User-State
   * 
   * @param userId ID des Benutzers
   * @param attribute Attribut-Name: 'hasRedCard' oder 'metroTrainingCompleted'
   */
  const handleActivateAttribute = async (userId: number, attribute: string) => {
    const key = `${userId}-${attribute}`;
    setAttributeLoading((prev) => ({ ...prev, [key]: true }));

    try {
      const response = await fetch("/api/changeUserAttributes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId, attribute }),
      });

      const data = await response.json();

      if (response.ok) {
        // Update den User im State
        setUsers((prevUsers) =>
          prevUsers.map((user) =>
            user.id === userId
              ? { ...user, [attribute]: true }
              : user
          )
        );
        setResetMessage(`✓ ${attribute === 'hasRedCard' ? 'Rote Karte' : 'Metro-Training'} freigeschalten`);
        setTimeout(() => setResetMessage(null), 3000);
      } else {
        setResetMessage(`✗ Fehler: ${data.message}`);
        setTimeout(() => setResetMessage(null), 3000);
      }
    } catch (err: any) {
      setResetMessage(`✗ Ein Fehler ist aufgetreten`);
      setTimeout(() => setResetMessage(null), 3000);
    } finally {
      setAttributeLoading((prev) => ({ ...prev, [key]: false }));
    }
  };

  /**
   * Öffnet den E-Mail-Composer für einen bestimmten Benutzer
   * 
   * @param email E-Mail-Adresse des Empfängers
   */
  const openEmailComposer = (email: string) => {
    setSelectedRecipientEmail(email);
  };

  if (selectedRecipientEmail) {
    return (
      <EmailComposer
        onBack={() => setSelectedRecipientEmail(null)}
        initialRecipients={[selectedRecipientEmail]}
        onSendSuccess={() => setSelectedRecipientEmail(null)}
      />
    );
  }

  // UI rendern
  return (
    <div className="p-4 bg-white rounded-lg shadow-md">
      <h2 className="text-xl font-bold mb-4">Kontaktliste</h2>

      {resetMessage && (
        <div className="mb-4 p-3 bg-blue-100 border border-blue-400 text-blue-700 rounded">
          {resetMessage}
        </div>
      )}

      {loading && <p>Lade Kontaktliste...</p>}
      {error && <p className="text-red-500">Fehler: {error}</p>}

      {!loading && !error && users.length === 0 && (
        <p>Keine Kontakte gefunden.</p>
      )}

      {!loading && !error && users.length > 0 && (
        <ul className="divide-y divide-gray-200">
          {users.map((user) => (
            <li key={user.id} className="py-4 flex flex-col">
              <div
                className="flex justify-between items-center cursor-pointer"
                onClick={() => openEmailComposer(user.email)}
              >
                <div className="flex flex-col">
                  <span className="font-medium text-gray-900">{user.firstname} {user.lastname}</span>
                  <span className="text-sm text-gray-600">{user.email}</span>
                  <span className="text-sm text-gray-600">{user.phone_number}</span>
                </div>
                <div className="ml-4 flex gap-2">
                  <button
                    onClick={(event) => {
                    event.stopPropagation();
                    toggleDetails(user.id);
                  }}
                    className="px-3 py-1 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    Details
                  </button>
                  {currentUser?.isAdmin && (
                    <button
                      onClick={() => handleResetPassword(user.id, user.name)}
                      className="px-3 py-1 bg-orange-600 text-white text-sm font-medium rounded-md hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-500"
                    >
                      Passwort zurücksetzen
                    </button>
                  )}
                </div>
              </div>

              {/* Detailbereich */}
              {expandedUserId === user.id && (
                <div className="mt-4 p-4 bg-gray-50 border rounded-md shadow-md">
                  <h3 className="text-lg font-bold mb-4">Details</h3>
                  <div className="flex justify-between items-center mb-4">
                    <span>
                      <strong>Rote Karte:</strong>{" "}
                      {user.hasRedCard ? "Ja" : "Nein"}
                    </span>
                    {currentUser?.isAdmin && !user.hasRedCard && (
                      <button
                        onClick={() => handleActivateAttribute(user.id, 'hasRedCard')}
                        disabled={attributeLoading[`${user.id}-hasRedCard`]}
                        className="ml-2 px-3 py-1 text-sm bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50"
                      >
                        {attributeLoading[`${user.id}-hasRedCard`] ? "Wird aktiviert..." : "Freischalten"}
                      </button>
                    )}
                  </div>
                  <div className="flex justify-between items-center mb-4">
                    <span>
                      <strong>Metro-Training abgeschlossen:</strong>{" "}
                      {user.metroTrainingCompleted ? "Ja" : "Nein"}
                    </span>
                    {currentUser?.isAdmin && !user.metroTrainingCompleted && (
                      <button
                        onClick={() => handleActivateAttribute(user.id, 'metroTrainingCompleted')}
                        disabled={attributeLoading[`${user.id}-metroTrainingCompleted`]}
                        className="ml-2 px-3 py-1 text-sm bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50"
                      >
                        {attributeLoading[`${user.id}-metroTrainingCompleted`] ? "Wird aktiviert..." : "Freischalten"}
                      </button>
                    )}
                  </div>
                  <div>
                    <strong>Pause:</strong>{" "}
                    {user.pauseStatus ? "Ja" : "Nein"}
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}