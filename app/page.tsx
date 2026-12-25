"use client";

/**
 * Hauptseite der Cafeplaner-Anwendung
 * 
 * Verantwortlichkeit:
 * - Prüft beim Laden, ob eine gültige JWT-Session existiert (check-session API)
 * - Zeigt LoginForm wenn nicht eingeloggt, sonst die Anwendung mit Header + aktiver View
 * - Verwaltet den globalen Anwendungszustand: Login-Status, Benutzername, Admin-Rolle, aktuelle View
 * - Steuert die Navigation zwischen Views über das BurgerMenu (via AppHeader)
 * 
 * Architektur: Single-Page-Application mit clientseitigem View-Routing (kein Next.js Router)
 * Alle Views werden als React-Komponenten gerendert, gesteuert durch den currentView-State.
 */

import React, { useState, useEffect } from "react";
import LoginForm from "./components/LoginForm";
import FilesView from "./components/FilesView";
import EmailsView from "./components/EmailsView";
import EmailsWriting from "./components/EmailWriting";
import ShiftSchedule from "./components/ShiftSchedule";
import AppHeader from "./components/AppHeader";
import Einkaufsliste from "./components/einkaufsliste";
import ContactListView from "./components/contactlistView";
import SignUp from "./components/SignUp";
import ProfileView from "./components/ProfileView";

/** Alle verfügbaren Ansichten der Anwendung */
type View = "files" | "planner" | "emails" | "einkaufsliste" | "signup" | "profile" | "contactlist";

export default function Home() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);       // Ob der Benutzer eingeloggt ist
  const [username, setUsername] = useState("");               // Benutzername des eingeloggten Users
  const [isAdmin, setIsAdmin] = useState(false);              // Ob der Benutzer Admin-Rechte hat
  const [currentView, setCurrentView] = useState<View>('planner'); // Aktuell angezeigte View (Standard: Schichtplan)
  const [isCheckingSession, setIsCheckingSession] = useState(true); // Ob gerade die Session geprüft wird (Ladebildschirm)

  // Session beim Laden prüfen
  useEffect(() => {
    const checkSession = async () => {
      try {
        const response = await fetch('/api/check-session');
        const data = await response.json();
        
        if (data.success && data.user) {
          setUsername(data.user.name);
          setIsAdmin(data.user.isAdmin || false);
          setIsLoggedIn(true);
        }
      } catch (error) {
        console.error('Session-Check Fehler:', error);
      } finally {
        setIsCheckingSession(false);
      }
    };

    checkSession();
  }, []);

  /** Wird vom LoginForm aufgerufen wenn Login erfolgreich war */
  const handleLogin = (user: string, admin?: boolean) => {
    setUsername(user);
    setIsAdmin(admin || false);
    setIsLoggedIn(true);
  };

  /** Logout: JWT-Cookie über API löschen und State zurücksetzen */
  const handleLogout = async () => {
    try {
      await fetch('/api/logout', { method: 'POST' });
    } catch (error) {
      console.error('Logout-Fehler:', error);
    }
    setIsLoggedIn(false);
    setUsername("");
    setIsAdmin(false);
  };

  const handleEmailsBack = () => {
    setCurrentView('planner');
  };

  // Zeige Ladebildschirm während Session-Check
  if (isCheckingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-blue-600">
        <div className="text-white text-xl">Laden...</div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return <LoginForm onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader
        username={username}
        isAdmin={isAdmin}
        onLogout={handleLogout}
        onSelectView={setCurrentView}
        currentView={currentView}
      />
      {currentView === 'planner' && <ShiftSchedule username={username} isAdmin={isAdmin} />}
      {currentView === 'files' && <FilesView username={username} />}
      {currentView === 'emails' && <EmailsWriting onBack={handleEmailsBack} />}
      {currentView === 'einkaufsliste' && (
        <div className="max-w-4xl mx-auto p-6">
          <Einkaufsliste />
        </div>
      )}
      {currentView === 'contactlist' && ( 
        <div className="max-w-4xl mx-auto p-6">
          <ContactListView />
        </div>
      )}
      {currentView === 'signup' && (
        <div className="max-w-4xl mx-auto p-6">
          <SignUp />
        </div>
      )}
      {currentView === 'profile' && (
        <div className="max-w-4xl mx-auto p-6">
          <ProfileView />
        </div>
      )}
    </div>
  );
}