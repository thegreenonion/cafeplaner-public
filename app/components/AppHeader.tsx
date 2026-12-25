"use client";

/**
 * AppHeader — Kopfzeile der Anwendung
 * 
 * Verantwortlichkeit:
 * - Zeigt Burger-Menü (Navigation), Benutzername + Admin-Badge, Abmelden-Button
 * - Wird sticky oben am Bildschirm fixiert (z-30)
 * - Leitet View-Wechsel über onSelectView an die Hauptseite weiter
 */

import BurgerMenu from "./BurgerMenu";

type View = 'files' | 'planner' | 'emails' | 'einkaufsliste' | 'signup' | 'profile' | 'contactlist';

interface AppHeaderProps {
  username: string;
  isAdmin: boolean;
  onLogout: () => void;
  onSelectView: (view: View) => void;
  currentView: View;
}

export default function AppHeader({ username, isAdmin, onLogout, onSelectView, currentView }: AppHeaderProps) {
  return (
    <div className="bg-white border-b sticky top-0 z-30">
      <div className="py-3 px-3 md:px-6">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <BurgerMenu
              username={username}
              onSelectView={onSelectView}
              currentView={currentView}
            />
            <span className="inline-flex items-center px-3 py-2 rounded-md text-sm font-medium bg-green-100 text-green-800">
              ✓ {username}
            </span>
            {isAdmin && (
              <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-bold bg-purple-100 text-purple-800">
                👑 Admin
              </span>
            )}
          </div>
          <button
            onClick={onLogout}
            className="px-4 py-2 rounded-md text-sm font-medium text-red-600 border border-red-300 hover:bg-red-50 transition-colors"
          >
            Abmelden
          </button>
        </div>
      </div>
    </div>
  );
}
