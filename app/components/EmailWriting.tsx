"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import "react-quill-new/dist/quill.snow.css"; // Importiere die Styles für react-quill-new

// Dynamischer Import von ReactQuillNew (wegen SSR in Next.js)
const ReactQuillNew = dynamic(() => import("react-quill-new"), { ssr: false });

interface User {
  id: string;
  name: string;
  firstname: string;
  lastname: string;
  email: string;
}

/**
 * EmailComposerProps Interface — Eigenschaften für den E-Mail-Composer
 */
interface EmailComposerProps {
  onBack: () => void; // Rückkehrfunktion
  initialRecipients?: string[];
  onSendSuccess?: () => void;
}

export default function EmailComposer({
  onBack,
  initialRecipients = [],
  onSendSuccess,
}: EmailComposerProps) {
  // ===== STATE-VARIABLEN =====
  /** Liste der E-Mail-Adressen der Empfänger */
  const [to, setTo] = useState<string[]>([]);
  /** Aktuell ausgewählter Benutzer (nicht verwendet) */
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  /** Liste aller verfügbaren Benutzer aus der Datenbank */
  const [users, setUsers] = useState<User[]>([]);
  /** Suchtext für die Benutzer-Suchleiste */
  const [searchTerm, setSearchTerm] = useState<string>("");
  /** Gefilterte Benutzerliste basierend auf Suchtext */
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  /** Betreff der E-Mail */
  const [subject, setSubject] = useState("");
  /** E-Mail-Body (HTML aus Rich-Text-Editor) */
  const [message, setMessage] = useState("");
  /** Array von hochgeladenen Anhängen */
  const [attachments, setAttachments] = useState<File[]>([]);

  // ===== API-AUFRUFE =====
  /** Laden aller verfügbaren Benutzer beim ersten Render */
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await fetch("/api/users");
        const data = await response.json();
        setUsers(data);
      } catch (error) {
        console.error("Fehler beim Abrufen der Benutzer:", error);
      }
    };

    fetchUsers();
  }, []);

  /**
   * Bearbeitet die Auswahl der initial übergebenen Empfänger
   * Wird aufgerufen wenn initialRecipients Props sich ändern
   * (z.B. bei Auswahl aus Kontaktliste)
   */
  useEffect(() => {
    if (initialRecipients.length === 0) {
      return;
    }

    setTo(Array.from(new Set(initialRecipients)));
  }, [initialRecipients]);

  /**
   * Filtert Benutzerliste basierend auf Suchterm
   * Sucht in Vorname, Nachname und vollständigem Namen
   * Wird ausgelöst wenn searchTerm oder users sich ändern
   */
  useEffect(() => {
    if (searchTerm === "") {
      setFilteredUsers([]);
    } else {
      const searchLower = searchTerm.toLowerCase();
      const results = users.filter((user) => {
        return (
          user.firstname.toLowerCase().includes(searchLower) ||
          user.lastname.toLowerCase().includes(searchLower) ||
          `${user.firstname} ${user.lastname}`.toLowerCase().includes(searchLower)
        );
      });
      setFilteredUsers(results);
    }
  }, [searchTerm, users]);

  /**
   * Fügt einen ausgewählten Benutzer zur Empfänger-Liste hinzu
   * Verhindert Duplikate durch Set-Logik
   * Setzt Suchfeld zurück nach Auswahl
   * 
   * @param user Ausgewählter Benutzer
   */
  const handleSelectUser = (user: User) => {
    if (!to.includes(user.email)) {
      setTo([...to, user.email]); // E-Mail-Adresse zur Liste hinzufügen
    }
    setSearchTerm("");
    setFilteredUsers([]);
  };

  /**
   * Fügt alle Benutzer zur Empfänger-Liste hinzu
   * Vermeidet Duplikate durch Set-Struktur
   */
  const handleAddAllUsers = () => {
    const allEmails = users.map((user) => user.email);
    setTo([...new Set([...to, ...allEmails])]); // Doppelte Einträge vermeiden
  };

  /**
   * Entfernt eine E-Mail-Adresse aus der Empfänger-Liste
   * 
   * @param email E-Mail-Adresse zu entfernen
   */
  const handleRemoveRecipient = (email: string) => {
    setTo(to.filter((recipient) => recipient !== email));
  };

  /**
   * Verarbeitet Datei-Upload für Anhänge
   * Fügt neue Dateien zur bestehenden Liste hinzu
   * 
   * @param event Change-Event vom File-Input
   */
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      // Konvertiere FileList in ein Array und füge es zu den bestehenden Anhängen hinzu
      const newFiles = Array.from(event.target.files);
      setAttachments((prev) => [...prev, ...newFiles]);
    }
  };

  /**
   * Entfernt eine Datei aus der Anhänge-Liste
   * 
   * @param index Index der Datei in der Liste
   */
  const handleRemoveAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  /**
   * Gibt das Icon für einen Dateityp zurück
   * 
   * @param type MIME-Type der Datei
   * @param isLarge true für große Icons, false für kleine
   * @returns Icon-String (Platzhalter-Implementierung)
   */
  const getFileIcon = (type: string, isLarge: boolean) => {
    // Placeholder function for file icons
    return isLarge ? "📄" : "📄";
  };

  /**
   * Formatiert die Dateigröße in KB
   * 
   * @param size Dateigröße in Bytes
   * @returns Formatierte Dateigröße als String
   */
  const formatFileSize = (size: number) => {
    // Placeholder function for file size formatting
    return `${(size / 1024).toFixed(2)} KB`;
  };

  /**
   * Verarbeitet das E-Mail-Formular und sendet die E-Mail
   * Loggt Daten in Console und sendet an /api/send-emails
   * Zeigt Erfolgs/Fehler-Meldung an
   * 
   * @param event Formular-Submit-Event
   */
  /**
   * Verarbeitet das E-Mail-Formular und sendet die E-Mail
   * Loggt Daten in Console und sendet an /api/send-emails
   * Zeigt Erfolgs/Fehler-Meldung an
   * 
   * @param event Formular-Submit-Event
   */
  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    // Log email data for debugging
    console.log("To:", to);
    console.log("Subject:", subject);
    console.log("Message (HTML):", message);
    console.log("Attachments:", attachments);

    fetch("/api/send-emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to,
        subject,
        message,
        attachments: attachments.map((file) => ({
          name: file.name,
          type: file.type,
          size: file.size,
        })),
      }),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to send email");
        }
        return response.json();
      })
      .then((data) => {
        console.log("Email sent successfully:", data);
        alert("E-Mail wurde erfolgreich gesendet!");
        onSendSuccess?.();
      })
      .catch((error) => {
        console.error("Error sending email:", error);
        alert("Fehler beim Senden der E-Mail.");
      });
  };

  return (
    <div className="py-4 px-3 md:px-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2">✉️ E-Mail verfassen</h2>
        <p className="text-gray-600">Schreibe eine neue Nachricht und füge Anhänge hinzu</p>
      </div>
      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-8">
        {/* Empfänger */}
        <div className="mb-4 relative">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Empfänger
          </label>

          <div className="relative">
            {/* Input für Benutzer bzw. Empfänger */}
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setSelectedUser(null);
              }}
              className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 pr-20"
              placeholder="Vorname oder Nachname eingeben"
            />

            {/* Dynamischer Button */}
            <button
              type="button"
              onClick={() => handleAddAllUsers()}
              className="absolute right-1 top-1/2 transform -translate-y-1/2 px-3 py-1 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1"
            >
              <span className="block sm:hidden">+</span> 
              <span className="hidden sm:block">Alle hinzufügen</span> {/* Text für größere Bildschirme */}
            </button>
          </div>

          {/* Dropdown-Menü mit Vorschlägen */}
          {filteredUsers.length > 0 && (
            <ul className="absolute z-10 bg-white border border-gray-300 rounded-md shadow-lg mt-1 w-full max-h-60 overflow-y-auto">
              {filteredUsers.map((user) => (
                <li
                  key={user.id}
                  onClick={() => handleSelectUser(user)}
                  className="px-4 py-2 text-sm text-black-700 hover:bg-gray-100 cursor-pointer transition"
                >
                  {user.name} ({user.email})
                </li>
              ))}
            </ul>
          )}

          {/* Ausgewählte Empfänger */}
          {to.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {to.map((email, index) => (
                <span
                  key={index}
                  className="flex items-center bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm"
                >
                  {email}
                  <button
                    type="button"
                    onClick={() => handleRemoveRecipient(email)}
                    className="ml-2 text-red-500 hover:text-red-700"
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Betreff */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Betreff
          </label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Betreff eingeben"
            required
          />
        </div>

        {/* Nachricht */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Nachricht
          </label>
          <ReactQuillNew
            value={message}
            onChange={setMessage}
            className="bg-white"
            placeholder="Nachricht schreiben..."
          />
        </div>

        {/* Datei-Upload */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Anhänge
          </label>
          <div
            className={`relative bg-gray-50 rounded-md p-3 border border-dashed transition-colors ${
              attachments.length > 0
                ? "border-blue-400"
                : "border-gray-300 hover:border-gray-400"
            }`}
          >
            <div className="flex items-center justify-between">
              <input
                type="file"
                multiple
                onChange={handleFileUpload}
                className="hidden"
                id="file-upload"
              />
              <label
                htmlFor="file-upload"
                className="text-sm text-blue-600 hover:underline cursor-pointer"
              >
                Dateien auswählen
              </label>
              <span className="text-xs text-gray-500">
                {attachments.length > 0
                  ? `${attachments.length} Datei(en) hochgeladen`
                  : "Keine Dateien ausgewählt"}
              </span>
            </div>
          </div>

          {/* Dateien auflisten */}
          {attachments.length > 0 && (
            <ul className="mt-2 space-y-1">
              {attachments.map((file, index) => (
                <li
                  key={index}
                  className="flex items-center justify-between text-sm text-gray-700"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-lg text-gray-500">
                      {getFileIcon(file.type, false)}
                    </span>
                    <span className="truncate">{file.name}</span>
                    <span className="text-xs text-gray-500">
                      ({formatFileSize(file.size)})
                    </span>
                  </div>
                  <button
                    onClick={() => handleRemoveAttachment(index)}
                    className="text-red-500 hover:text-red-700 text-xs"
                  >
                    Löschen
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Buttons */}
        <div className="flex justify-between">
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 rounded-md text-sm font-medium text-gray-600 border border-gray-300 hover:bg-gray-50 transition"
          >
            Zurück
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition"
          >
            Senden
          </button>
        </div>
      </form>
    </div>
  );
}