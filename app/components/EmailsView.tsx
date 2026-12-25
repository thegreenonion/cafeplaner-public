"use client";

import { useState } from "react";
import EmailComposer from "./EmailWriting";

/**
 * EmailsViewProps Interface — Properties für die E-Mails-Ansicht
 */
interface EmailsViewProps {
  username: string;
}

/**
 * EmailsView Komponente — Hub für E-Mail-Funktionen
 * Zeigt E-Mail-Optionen und leitet zu EmailComposer weiter
 */
export default function EmailsView({ username }: EmailsViewProps) {
  // State um zwischen E-Mail-Listenansicht und Composer zu togglen
  const [isComposing, setIsComposing] = useState(false);

  // Öffnet den E-Mail-Composer
  const handleComposeClick = () => {
    setIsComposing(true); // Zustand auf "E-Mail schreiben" setzen
  };

  // Schließt den E-Mail-Composer und kehrt zur Listenansicht zurück
  const handleBackClick = () => {
    setIsComposing(false); // Zustand auf "E-Mail-Liste" zurücksetzen
  };

  if (isComposing) {
    // Zeige die EmailWriting-Komponente
    return <EmailComposer onBack={handleBackClick} />;
  }

  // Standardansicht (E-Mail-Liste)
  return (
    <div className="py-4 px-3 md:px-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2">✉️ E-Mails</h2>
        <p className="text-gray-600">Nachrichten an alle oder an einzelne</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center justify-center">
        {/* Main Content */}
        <div className="lg:col-span-12 flex justify-center">
          <div className="bg-white rounded-lg shadow-md p-8 text-center w-full">
            <p className="text-gray-500 mb-4">
              Die E-Mail-Funktionalität wird hier implementiert
            </p>
            <button
              onClick={handleComposeClick} // Button-Click-Handler
              className="px-6 py-3 rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition"
            >
              Neue E-Mail verfassen
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}