"use client";

/**
 * ShiftSchedule — Hauptkomponente für die Schichtplanung (Wochenansicht)
 * 
 * Verantwortlichkeit:
 * - Zeigt den Schichtplan als 5-Tage-Wochenansicht (Mo–Fr) an
 * - Jeder Tag hat Früh- und Spätschicht mit je 3 Plätzen
 * - Benutzer können sich über ein Modal eintragen/austragen
 * - Farbcodierung: Grün (voll), Gelb (fast voll), Rot (noch frei), Grau (Feiertag/Ferien)
 * - Integriert Schulferien (schulferien-api.de) und Feiertage (api-feiertage.de) für Berlin
 * - Bietet Umschaltung zur Monatsansicht (StackedMonthCalendar)
 * - Kommentarfeld pro Schicht (z.B. für Sonderevents)
 * 
 * Datenfluss:
 * - Lädt Schichtdaten von /api/shifts (GET, geschützt mit JWT)
 * - Eintragen über /api/eintragen (POST)
 * - Austragen über /api/austragen (POST)
 * - Kommentar über /api/shift-comment (POST, geschützt mit JWT)
 */

import { useState, useEffect } from "react";
import StackedMonthCalendar from "./altshiftscheduleview";

/** Props: Benutzername und Admin-Status werden von der Hauptseite übergeben */
interface ShiftScheduleProps {
  username: string;
  isAdmin: boolean;
}

/** Datenstruktur einer einzelnen Schicht (Früh oder Spät) aus der Datenbank */
interface ShiftData {
  id: number;
  date: string;                 // Datum im Format YYYY-MM-DD
  late: boolean;                // false = Frühschicht, true = Spätschicht
  firstName: string | null;     // Name des 1. Slots (Einkäufer)
  secondName: string | null;    // Name des 2. Slots
  thirdName: string | null;     // Name des 3. Slots
  firstUserId: number | null;   // User-ID des 1. Slots (für Vergleich beim Ein-/Austragen)
  secondUserId: number | null;  // User-ID des 2. Slots
  thirdUserId: number | null;   // User-ID des 3. Slots
  shiftcomment: string | null;  // Optionaler Kommentar zur Schicht
}

/** Zusammenfassung eines Tages: gruppiert Früh- und Spätschicht */
interface DayShifts {
  date: string;
  early: ShiftData | null;
  late: ShiftData | null;
}

export default function ShiftSchedule({ username, isAdmin }: ShiftScheduleProps) {
  // ===== STATE-VARIABLEN =====
  const [currentWeekStart, setCurrentWeekStart] = useState(getMonday(new Date())); // Montag der aktuell angezeigten Woche
  const [shifts, setShifts] = useState<ShiftData[]>([]);             // Alle Schichten aus der Datenbank
  const [loading, setLoading] = useState(true);                       // Ladezustand bei erstem Laden
  const [showMonthView, setShowMonthView] = useState(false);          // Toggle: Monatsansicht aktiv?
  const [showEditModal, setShowEditModal] = useState(false);          // Ist das Schicht-Bearbeitungs-Modal geöffnet?
  const [selectedDate, setSelectedDate] = useState("");               // Datum des angeklickten Tages (für Modal)
  const [saving, setSaving] = useState(false);                        // Wird gerade ein-/ausgetragen oder gespeichert?
  const [earlyComment, setEarlyComment] = useState("");               // Kommentar-Text für Frühschicht
  const [lateComment, setLateComment] = useState("");                 // Kommentar-Text für Spätschicht
  const [holidayDates, setHolidayDates] = useState<Set<string>>(new Set()); // Set aller Feiertage/Ferientage (YYYY-MM-DD)
  const [holidayNames, setHolidayNames] = useState<Map<string, string>>(new Map()); // Map: Datum → Name des Feiertags/Ferien
  const [currentUserId, setCurrentUserId] = useState<number | null>(null); // User-ID des eingeloggten Benutzers

  // ===== INITIALES LADEN =====
  // Beim ersten Render: Schichten, Ferien, Feiertage und aktuelle User-ID laden
  useEffect(() => {
    fetchShifts();
    fetchHolidays(new Date().getFullYear());
    fetchFeiertage(new Date().getFullYear());
    fetchCurrentUserId();
  }, []);

  /**
   * Lädt Berliner Schulferien von der externen API schulferien-api.de
   * Iteriert über Start-/Enddatum jeder Ferienperiode und fügt jeden Tag zum Set hinzu
   */
  const fetchHolidays = async (year: number) => {
    try {
      const res = await fetch(`https://schulferien-api.de/api/v1/${year}/BE`);
      const data = await res.json();
      const dates = new Set<string>();
      const names = new Map<string, string>();
      for (const entry of data) {
        const start = new Date(entry.start);
        const end = new Date(entry.end);
        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          dates.add(key);
          names.set(key, entry.name_cp);
        }
      }
      setHolidayDates(prev => {
        const merged = new Set(prev);
        dates.forEach(d => merged.add(d));
        return merged;
      });
      setHolidayNames(prev => {
        const merged = new Map(prev);
        names.forEach((v, k) => merged.set(k, v));
        return merged;
      });
    } catch (error) {
      console.error('Failed to fetch holidays:', error);
    }
  };

  /**
   * Lädt Berliner Feiertage von der externen API api-feiertage.de
   * Filtert nach Berlin (be=1) oder bundesweiten Feiertagen (all_states=1)
   */
  const fetchFeiertage = async (year: number) => {
    try {
      const res = await fetch(`https://get.api-feiertage.de?years=${year}&states=be`);
      const data = await res.json();
      if (data.status === 'success' && data.feiertage) {
        const dates = new Set<string>();
        const names = new Map<string, string>();
        for (const ft of data.feiertage) {
          if (ft.be === '1' || ft.all_states === '1') {
            dates.add(ft.date);
            names.set(ft.date, ft.fname);
          }
        }
        setHolidayDates(prev => {
          const merged = new Set(prev);
          dates.forEach(d => merged.add(d));
          return merged;
        });
        setHolidayNames(prev => {
          const merged = new Map(prev);
          names.forEach((v, k) => merged.set(k, v));
          return merged;
        });
      }
    } catch (error) {
      console.error('Failed to fetch Feiertage:', error);
    }
  };

  /** Holt die User-ID des eingeloggten Benutzers — wird für ID-basierten Vergleich beim Ein-/Austragen gebraucht */
  const fetchCurrentUserId = async () => {
    try {
      const sessionResponse = await fetch('/api/check-session/');
      const sessionData = await sessionResponse.json();
      if (sessionData.success && sessionData.user) {
        setCurrentUserId(sessionData.user.id);
      }
    } catch (error) {
      console.error('Failed to fetch current user ID:', error);
    }
  };

  /** 
   * Lädt alle Schichtdaten von der geschützten /api/shifts Route
   * Mappt die Datenbank-Antwort auf das ShiftData-Interface
   */
  const fetchShifts = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/shifts');
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      // Map database shifts to ShiftData format - Namen werden direkt zugeordnet
      const mappedShifts: ShiftData[] = data.map((shift: any) => ({
        id: shift.id,
        date: shift.date,
        late: shift.late ? true : false,
        firstName: shift.firstName || null,
        secondName: shift.secondName || null,
        thirdName: shift.thirdName || null,
        firstUserId: shift.firstUserId || null,
        secondUserId: shift.secondUserId || null,
        thirdUserId: shift.thirdUserId || null,
        shiftcomment: shift.shiftcomment || null,
      }));
      
      setShifts(mappedShifts);
    } catch (error) {
      console.error('Failed to fetch shifts:', error);
    } finally {
      setLoading(false);
    }
  };

  // Wenn Monatsansicht aktiv ist, zeige die Monatsansicht-Komponente
  if (showMonthView) {
    return (
      <div>
        <div className="px-3 py-2 bg-white border-b">
          <button
            onClick={() => setShowMonthView(false)}
            className="px-4 py-2 rounded-md text-sm font-medium text-blue-600 border border-blue-300 hover:bg-blue-50 transition-colors"
          >
            ← Zurück zur Wochenansicht
          </button>
        </div>
        <StackedMonthCalendar username={username} isAdmin={isAdmin} />
      </div>
    );
  }

  const daysOfWeek = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag"];

  function getMonday(date: Date): Date {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  }

  const previousWeek = () => {
    const newDate = new Date(currentWeekStart);
    newDate.setDate(newDate.getDate() - 7);
    setCurrentWeekStart(newDate);
    const year = newDate.getFullYear();
    if (!Array.from(holidayDates).some(d => d.startsWith(String(year)))) {
      fetchHolidays(year);
      fetchFeiertage(year);
    }
  };

  const nextWeek = () => {
    const newDate = new Date(currentWeekStart);
    newDate.setDate(newDate.getDate() + 7);
    setCurrentWeekStart(newDate);
    const year = newDate.getFullYear();
    if (!Array.from(holidayDates).some(d => d.startsWith(String(year)))) {
      fetchHolidays(year);
      fetchFeiertage(year);
    }
  };

  const formatDate = (date: Date): string => {
    // Format as YYYY-MM-DD in local timezone
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const getWeekDates = (): Date[] => {
    const dates = [];
    for (let i = 0; i < 5; i++) {
      const date = new Date(currentWeekStart);
      date.setDate(date.getDate() + i);
      dates.push(date);
    }
    return dates;
  };

  const getShiftsForDate = (date: string): DayShifts => {
    const earlyShift = shifts.find(shift => {
      const shiftDate = new Date(shift.date);
      const shiftDateStr = formatDate(shiftDate);
      return shiftDateStr === date && !shift.late;
    });
    
    const lateShift = shifts.find(shift => {
      const shiftDate = new Date(shift.date);
      const shiftDateStr = formatDate(shiftDate);
      return shiftDateStr === date && shift.late;
    });
    
    return {
      date,
      early: earlyShift || null,
      late: lateShift || null,
    };

  };

  const handleOpenModal = (date: string) => {
    setSelectedDate(date);
    const dayShifts = getShiftsForDate(date);
    setEarlyComment(dayShifts.early?.shiftcomment || "");
    setLateComment(dayShifts.late?.shiftcomment || "");
    setShowEditModal(true);
  };

  /**
   * Trägt den aktuellen Benutzer in einen Schicht-Slot ein
   * Holt zuerst die User-ID über check-session, sendet dann an /api/eintragen
   * Nach Erfolg werden die Schichtdaten neu geladen
   */
  const handleEintragen = async (slot: 'first' | 'second' | 'third', isLate: boolean) => {
    setSaving(true);
    try {
      const sessionResponse = await fetch('/api/check-session/');
      const sessionData = await sessionResponse.json();
      const uid = sessionData.user.id;
      
      await fetch('/api/eintragen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid,
          kennzeichnung: slot,
          date: selectedDate,
          late: isLate
        }),
      });
      
      await fetchShifts();
    } catch (error) {
      console.error('Eintragen failed:', error);
    } finally {
      setSaving(false);
    }
  };

  /** Entfernt den Benutzer aus einem Schicht-Slot (setzt Slot auf NULL in der DB) */
  const handleAustragen = async (slot: 'first' | 'second' | 'third', isLate: boolean) => {
    setSaving(true);
    try {
      await fetch('/api/austragen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kennzeichnung: slot,
          date: selectedDate,
          late: isLate
        }),
      });
      
      await fetchShifts();
    } catch (error) {
      console.error('Austragen failed:', error);
    } finally {
      setSaving(false);
    }
  };

  /** Speichert einen Kommentar für die Früh- oder Spätschicht eines Tages */
  const handleSaveComment = async (isLate: boolean) => {
    setSaving(true);
    try {
      await fetch('/api/shift-comment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: selectedDate,
          late: isLate,
          comment: isLate ? lateComment : earlyComment
        }),
      });
      
      await fetchShifts();
    } catch (error) {
      console.error('Save comment failed:', error);
    } finally {
      setSaving(false);
    }
  };

  const isToday = (date: Date): boolean => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  /** Zählt belegte Plätze einer Schicht (0-3) — für Farbcodierung */
  const getFilledCount = (shift: ShiftData | null): number => {
    if (!shift) return 0;
    return [shift.firstName, shift.secondName, shift.thirdName].filter(Boolean).length;
  };

  /** Gibt die Farbcodierung für eine bestimmte Belegungsanzahl zurück */
  const getShiftStatus = (count: number): { label: string; color: string } => {
    if (count >= 3) return { label: 'Voll', color: 'bg-green-500' };
    if (count === 2) return { label: 'Fast voll', color: 'bg-orange-400' };
    if (count === 1) return { label: '1/3', color: 'bg-yellow-400' };
    return { label: 'Frei', color: 'bg-gray-300' };
  };

  // Gibt den Gesamtstatus eines Tages zurück: 'full' (3+3), 'partial' (2+2), 'empty' (weniger)
  const getDayStatus = (dayShifts: DayShifts): 'full' | 'partial' | 'empty' => {
    const earlyCount = getFilledCount(dayShifts.early);
    const lateCount = getFilledCount(dayShifts.late);
    
    if (earlyCount >= 3 && lateCount >= 3) return 'full';
    if (earlyCount >= 2 && lateCount >= 2) return 'partial';
    return 'empty';
  };

  const weekDates = getWeekDates();
  const weekStart = weekDates[0];
  const weekEnd = weekDates[4];

  return (
    <div className="min-h-screen bg-gray-50 py-4 px-3 md:py-6 md:px-6">
      {/* Titel */}
      <div className="text-center mb-6">
        <h1 className="text-3xl md:text-4xl font-bold text-blue-600 mb-2">📋 Schichtplan</h1>
        <p className="text-gray-600">Wochenplanung (Montag - Freitag)</p>
      </div>

      <div className="bg-white rounded-lg shadow-md p-4 md:p-6">
        {/* Wochen Navigation */}
        <div className="flex justify-between items-center mb-6 flex-wrap gap-3">
          <button
            onClick={previousWeek}
            className="px-4 py-2 rounded-md text-sm font-medium text-blue-600 border border-blue-300 hover:bg-blue-50 transition-colors"
          >
            ← Vorherige Woche
          </button>
          
          <div className="text-center">
            <h4 className="text-lg md:text-xl font-bold">
              {weekStart.toLocaleDateString('de-DE', { day: '2-digit', month: 'short' })} -{' '}
              {weekEnd.toLocaleDateString('de-DE', { day: '2-digit', month: 'short', year: 'numeric' })}
            </h4>
          </div>
          
          <button
            onClick={nextWeek}
            className="px-4 py-2 rounded-md text-sm font-medium text-blue-600 border border-blue-300 hover:bg-blue-50 transition-colors"
          >
            Nächste Woche →
          </button>
        </div>

        {/* Monatsansicht Button */}
        <div className="flex justify-center mb-4">
          <button
            onClick={() => setShowMonthView(true)}
            className="px-6 py-2 rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-sm"
          >
            📅 Monatsansicht
          </button>
        </div>

        {/* Wochenübersicht - Mobile First Grid */}
        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-600">Laden...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {weekDates.map((date, index) => {
              const dateStr = formatDate(date);
              const dayShifts = getShiftsForDate(dateStr);
              const today = isToday(date);
              const isHoliday = holidayDates.has(dateStr);
              const holidayName = holidayNames.get(dateStr);
              const dayStatus = getDayStatus(dayShifts);

              // Farben basierend auf Tagesstatus - Pastell
              const statusColors = {
                full: { border: 'border-green-200', bg: 'bg-green-50', header: 'bg-green-100 text-green-800' },
                partial: { border: 'border-amber-200', bg: 'bg-amber-50', header: 'bg-amber-100 text-amber-800' },
                empty: { border: 'border-rose-200', bg: 'bg-rose-50', header: 'bg-rose-100 text-rose-800' }
              };
              const holidayColors = { border: 'border-gray-300', bg: 'bg-gray-100', header: 'bg-gray-200 text-gray-500' };
              const colors = isHoliday ? holidayColors : statusColors[dayStatus];

              return (
                <div
                  key={dateStr}
                  onClick={() => !isHoliday && handleOpenModal(dateStr)}
                  className={`
                    min-h-[180px] rounded-lg shadow-sm
                    transition-all duration-200
                    border-2 ${colors.border} ${colors.bg}
                    ${isHoliday ? 'opacity-60' : 'cursor-pointer hover:-translate-y-1 hover:shadow-lg'}
                    ${today ? 'ring-2 ring-blue-500 ring-offset-2' : ''}
                  `}
                >
                  {/* Card Header */}
                  <div className={`
                    p-3 rounded-t-lg ${colors.header}
                  `}>
                    <div className="font-bold">{daysOfWeek[index]}</div>
                    <div className="text-sm opacity-90">
                      {date.toLocaleDateString('de-DE', { day: '2-digit', month: 'short' })}
                    </div>
                    {isHoliday && holidayName && (
                      <div className="text-xs mt-1 font-medium text-gray-500">🏖️ {holidayName}</div>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="p-3 space-y-2">
                    {/* Frühschicht */}
                    {(() => {
                      const earlyCount = getFilledCount(dayShifts.early);
                      const earlyStatus = getShiftStatus(earlyCount);
                      return (
                        <div className="text-xs">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium text-yellow-600"> Frühschicht</span>
                            <span className={`px-1.5 py-0.5 rounded text-[10px] text-white ${earlyStatus.color}`}>
                              {earlyStatus.label}
                            </span>
                          </div>
                          {dayShifts.early ? (
                            <div className="text-gray-600 text-xs">
                              {[dayShifts.early.firstName, dayShifts.early.secondName, dayShifts.early.thirdName]
                                .filter(Boolean).join(', ') || 'Keine'}
                            </div>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </div>
                      );
                    })()}
                    {/* Spätschicht */}
                    {(() => {
                      const lateCount = getFilledCount(dayShifts.late);
                      const lateStatus = getShiftStatus(lateCount);
                      return (
                        <div className="text-xs">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium text-indigo-600"> Spätschicht</span>
                            <span className={`px-1.5 py-0.5 rounded text-[10px] text-white ${lateStatus.color}`}>
                              {lateStatus.label}
                            </span>
                          </div>
                          {dayShifts.late ? (
                            <div className="text-gray-600 text-xs">
                              {[dayShifts.late.firstName, dayShifts.late.secondName, dayShifts.late.thirdName]
                                .filter(Boolean).join(', ') || 'Keine'}
                            </div>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal - Schicht eintragen */}
      {showEditModal && (
        <div className="fixed inset-0 backdrop-blur-md bg-black/30 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex justify-between items-center p-4 border-b">
              <h3 className="text-lg font-bold">
                Schicht eintragen - {selectedDate && new Date(selectedDate).toLocaleDateString('de-DE', { weekday: 'long', day: '2-digit', month: 'long' })}
              </h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
              >
                ×
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 space-y-6">
              {(() => {
                const dayShifts = getShiftsForDate(selectedDate);
                const earlyCount = getFilledCount(dayShifts.early);
                const lateCount = getFilledCount(dayShifts.late);
                const earlyStatus = getShiftStatus(earlyCount);
                const lateStatus = getShiftStatus(lateCount);
                return (
                  <>
                    {/* Frühschicht */}
                    <div className={`rounded-lg p-4 ${earlyCount >= 3 ? 'bg-green-50 border-2 border-green-300' : earlyCount === 2 ? 'bg-orange-50 border border-orange-200' : 'bg-yellow-50'}`}>
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-bold text-yellow-700"> Frühschicht</h4>
                        <span className={`px-2 py-1 rounded text-xs text-white ${earlyStatus.color}`}>
                          {earlyCount}/3 - {earlyStatus.label}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {(['first', 'second', 'third'] as const).map((slot, idx) => {
                          const nameKey = `${slot}Name` as 'firstName' | 'secondName' | 'thirdName';
                          const userIdKey = `${slot}UserId` as 'firstUserId' | 'secondUserId' | 'thirdUserId';
                          const name = dayShifts.early?.[nameKey];
                          const userId = dayShifts.early?.[userIdKey];
                          const isFull = earlyCount >= 3;
                          const isOwnName = userId === currentUserId;
                          const slotLabel = idx === 0 ? 'Einkauf' : `Slot ${idx + 1}`;
                          return (
                            <div key={slot} className="flex items-center justify-between">
                              <span className="text-sm text-gray-600">{slotLabel}:</span>
                              {name ? (
                                <div className="flex items-center gap-2">
                                  <span className={`px-3 py-1 rounded-md text-sm font-medium ${isOwnName ? 'bg-yellow-200 text-yellow-900 ring-2 ring-yellow-400' : 'bg-yellow-100 text-yellow-800'}`}>
                                    {name}
                                  </span>
                                  {isOwnName && (
                                    <button
                                      onClick={() => handleAustragen(slot, false)}
                                      disabled={saving}
                                      className="px-2 py-1 rounded-md text-xs font-medium text-red-600 border border-red-300 hover:bg-red-50 transition-colors disabled:opacity-50"
                                    >
                                      ✕
                                    </button>
                                  )}
                                </div>
                              ) : isFull ? (
                                <span className="px-3 py-1 text-gray-400 text-sm">-</span>
                              ) : (
                                <button
                                  onClick={() => handleEintragen(slot, false)}
                                  disabled={saving}
                                  className="px-3 py-1 rounded-md text-sm font-medium text-white bg-yellow-500 hover:bg-yellow-600 transition-colors disabled:opacity-50"
                                >
                                  {saving ? '...' : 'Eintragen'}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      {earlyCount >= 3 && (
                        <p className="text-green-600 text-sm mt-3 font-medium">✓ Schicht ist voll besetzt!</p>
                      )}
                      {earlyCount === 2 && (
                        <p className="text-orange-600 text-sm mt-3">Noch 1 Platz verfügbar</p>
                      )}
                      {/* Kommentar */}
                      <div className="mt-3 pt-3 border-t border-yellow-200">
                        <label className="block text-xs font-medium text-gray-700 mb-1">Kommentar:</label>
                        <textarea
                          value={earlyComment}
                          onChange={(e) => setEarlyComment(e.target.value)}
                          placeholder="Notiz zur Frühschicht..."
                          className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 resize-none"
                          rows={2}
                        />
                        <button
                          onClick={() => handleSaveComment(false)}
                          disabled={saving}
                          className="mt-2 px-3 py-1 rounded-md text-xs font-medium text-white bg-yellow-600 hover:bg-yellow-700 transition-colors disabled:opacity-50"
                        >
                          {saving ? 'Speichern...' : 'Kommentar speichern'}
                        </button>
                      </div>
                    </div>

                    {/* Spätschicht */}
                    <div className={`rounded-lg p-4 ${lateCount >= 3 ? 'bg-green-50 border-2 border-green-300' : lateCount === 2 ? 'bg-orange-50 border border-orange-200' : 'bg-indigo-50'}`}>
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-bold text-indigo-700"> Spätschicht</h4>
                        <span className={`px-2 py-1 rounded text-xs text-white ${lateStatus.color}`}>
                          {lateCount}/3 - {lateStatus.label}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {(['first', 'second', 'third'] as const).map((slot, idx) => {
                          const nameKey = `${slot}Name` as 'firstName' | 'secondName' | 'thirdName';
                          const userIdKey = `${slot}UserId` as 'firstUserId' | 'secondUserId' | 'thirdUserId';
                          const name = dayShifts.late?.[nameKey];
                          const userId = dayShifts.late?.[userIdKey];
                          const isFull = lateCount >= 3;
                          const isOwnName = userId === currentUserId;
                          const slotLabel = idx === 0 ? 'Slot 1' : `Slot ${idx + 1}`;
                          return (
                            <div key={slot} className="flex items-center justify-between">
                              <span className="text-sm text-gray-600">{slotLabel}:</span>
                              {name ? (
                                <div className="flex items-center gap-2">
                                  <span className={`px-3 py-1 rounded-md text-sm font-medium ${isOwnName ? 'bg-indigo-200 text-indigo-900 ring-2 ring-indigo-400' : 'bg-indigo-100 text-indigo-800'}`}>
                                    {name}
                                  </span>
                                  {isOwnName && (
                                    <button
                                      onClick={() => handleAustragen(slot, true)}
                                      disabled={saving}
                                      className="px-2 py-1 rounded-md text-xs font-medium text-red-600 border border-red-300 hover:bg-red-50 transition-colors disabled:opacity-50"
                                    >
                                      ✕
                                    </button>
                                  )}
                                </div>
                              ) : isFull ? (
                                <span className="px-3 py-1 text-gray-400 text-sm">-</span>
                              ) : (
                                <button
                                  onClick={() => handleEintragen(slot, true)}
                                  disabled={saving}
                                  className="px-3 py-1 rounded-md text-sm font-medium text-white bg-indigo-500 hover:bg-indigo-600 transition-colors disabled:opacity-50"
                                >
                                  {saving ? '...' : 'Eintragen'}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      {lateCount >= 3 && (
                        <p className="text-green-600 text-sm mt-3 font-medium">✓ Schicht ist voll besetzt!</p>
                      )}
                      {lateCount === 2 && (
                        <p className="text-orange-600 text-sm mt-3">Noch 1 Platz verfügbar</p>
                      )}
                      {/* Kommentar */}
                      <div className="mt-3 pt-3 border-t border-indigo-200">
                        <label className="block text-xs font-medium text-gray-700 mb-1">Kommentar:</label>
                        <textarea
                          value={lateComment}
                          onChange={(e) => setLateComment(e.target.value)}
                          placeholder="Notiz zur Spätschicht..."
                          className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none"
                          rows={2}
                        />
                        <button
                          onClick={() => handleSaveComment(true)}
                          disabled={saving}
                          className="mt-2 px-3 py-1 rounded-md text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 transition-colors disabled:opacity-50"
                        >
                          {saving ? 'Speichern...' : 'Kommentar speichern'}
                        </button>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end p-4 border-t">
              <button
                onClick={() => setShowEditModal(false)}
                className="px-4 py-2 rounded-md text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                Schließen
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}