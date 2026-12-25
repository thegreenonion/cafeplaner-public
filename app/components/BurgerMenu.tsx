"use client";

/**
 * BurgerMenu — Seitennavigation als Slide-in-Menü (Offcanvas)
 * Verantwortlichkeit:
 * - Hamburger-Icon öffnet ein Seitenmenü von links
 * - Enthält alle Navigations-Einträge (Dateien, Schichtplan, E-Mails, etc.)
 * - Admin-Only: „Benutzer Hinzufügen" wird nur für Admins angezeigt
 * - Prüft Admin-Status eigenständig über /api/check-session
 * - Aktive View wird visuell hervorgehoben (blaue Randlinie)
 */

import { useState, useEffect } from "react";
// BurgerMenu Component Props Interface
interface BurgerMenuProps {
  username: string;
  onSelectView: (
    view:
      | "files"
      | "planner"
      | "emails"
      | "einkaufsliste"
      | "signup"
      | "profile"
      | "contactlist",
  ) => void;
  currentView:
    | "files"
    | "planner"
    | "emails"
    | "einkaufsliste"
    | "signup"
    | "profile"
    | "contactlist";
}

// BurgerMenu Componente
export default function BurgerMenu({
  username,
  onSelectView,
  currentView,
}: BurgerMenuProps) {
  const [show, setShow] = useState(false);
  const [isAdminState, setIsAdminState] = useState(false);
  const handleClose = () => setShow(false);
  const handleShow = () => setShow(true);

  useEffect(() => {
    let mounted = true;
    async function loadAdmin() {
      try {
        const res = await fetch("/api/check-session/");
        if (!res.ok) {
          if (mounted) setIsAdminState(false);
          return;
        }
        const data = await res.json();
        if (mounted) setIsAdminState(Boolean(data?.user?.isAdmin));
      } catch (e) {
        if (mounted) setIsAdminState(false);
      }
    }
    loadAdmin();
    return () => {
      mounted = false;
    };
  }, []);

  const handleMenuClick = (
    view:
      | "files"
      | "planner"
      | "emails"
      | "einkaufsliste"
      | "signup"
      | "profile"
      | "contactlist",
  ) => {
    onSelectView(view);
    setShow(false);
  };

  // Menü-Elemente definieren
  const menuItems = [
    {
      id: "files" as const,
      icon: "📁",
      label: "Dateien",
      badge: null,
      description: "Dateiablage & Verwaltung",
    },
    {
      id: "planner" as const,
      icon: "📋",
      label: "Schichtplan",
      badge: null,
      description: "Wochenplanung & Zuweisung",
    },
    {
      id: "emails" as const,
      icon: "✉️",
      label: "E-Mails",
      description: "Verfasse neue E-Mails",
    },
    {
      id: "einkaufsliste" as const,
      icon: "🛒",
      label: "Einkaufsliste",
      badge: null,
      description: "Einkaufsliste & Verwaltung",
    },
    {
      id: "signup" as const,
      icon: "➕",
      label: "Benutzer Hinzufügen",
      badge: null,
      description: "Neuen Benutzer anlegen",
    },
    {
      id: "contactlist" as const,
      icon: "📇",
      label: "Kontaktliste",
      badge: null,
      description: "Alle gespeicherten Kontakte",
    },
    {
      id: "profile" as const,
      icon: "👤",
      badge: null,
      label: "Profil",
      description: "Benutzerprofil & Einstellungen",
    },
  ];

  return (
    <>
      {/* Burger Icon Button */}
      <button
        onClick={handleShow}
        className="w-10 h-10 flex flex-col justify-center items-center border border-gray-300 rounded-lg bg-white hover:bg-gray-50 hover:border-blue-600 active:scale-95 transition-all"
      >
        <div className="w-5.5 h-0.5 bg-gray-800 rounded my-0.5 transition-all"></div>
        <div className="w-5.5 h-0.5 bg-gray-800 rounded my-0.5 transition-all"></div>
        <div className="w-5.5 h-0.5 bg-gray-800 rounded my-0.5 transition-all"></div>
      </button>

      {/* Backdrop Overlay */}
      {show && (
        <div
          className="fixed inset-0 backdrop-blur-md bg-white/20 z-40"
          onClick={handleClose}
        />
      )}

      {/* Offcanvas Menu */}
      <div
        className={`
        fixed top-0 left-0 h-full w-80 bg-white/90 backdrop-blur-xl shadow-2xl border-r border-white/20 z-50 transform transition-transform duration-300
        ${show ? "translate-x-0" : "-translate-x-full"}
      `}
      >
        {/* Header */}
        <div className="bg-blue-600 text-white p-4 flex justify-between items-center border-b">
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleMenuClick("planner")}
              className="text-2xl hover:scale-125 active:scale-95 transition-transform cursor-pointer"
              title="Schichtplan"
            >
              🏠
            </button>
            <div>
              <div className="font-bold">Dashboard</div>
              <small className="opacity-90">{username}</small>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="text-white text-3xl leading-none hover:opacity-75"
          >
            ×
          </button>
        </div>

        {/* Section Label */}
        <div className="p-3 bg-gray-100 border-b">
          <small className="text-gray-600 uppercase font-bold text-xs">
            Hauptmenü
          </small>
        </div>

        {/* Menu Items */}
        <div className="overflow-y-auto max-h-[calc(100vh-200px)]">
          {menuItems
            .filter((item) => item.id !== "signup" || isAdminState)
            .map((item) => (
              <button
                key={item.id}
                onClick={() => handleMenuClick(item.id)}
                className={`
                  w-full p-4 flex items-start justify-between text-left border-l-4 transition-all
                  hover:bg-gray-50
                  ${
                    currentView === item.id
                      ? "bg-blue-50 border-blue-600"
                      : "border-transparent"
                  }
                `}
              >
                <div className="flex items-start">
                  <span className="text-3xl mr-4">{item.icon}</span>
                  <div>
                    <div className="font-bold mb-1">{item.label}</div>
                    <small className="text-gray-600">{item.description}</small>
                  </div>
                </div>
              </button>
            ))}
        </div>

        {/* Footer */}
        <div className="absolute bottom-0 left-0 right-0 p-3 border-t bg-gray-100">
          <small className="text-gray-600 block text-center">
            Version 1.0.0
          </small>
        </div>
      </div>
    </>
  );
}
