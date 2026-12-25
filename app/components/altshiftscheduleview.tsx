"use client";

import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface StackedMonthCalendarProps {
  username: string;
  isAdmin?: boolean;
}

interface ShiftData {
  id: number;
  date: string;
  late: boolean;
  firstName: string | null;
  secondName: string | null;
  thirdName: string | null;
  shiftcomment: string | null;
}

interface DayShifts {
  date: string;
  early: ShiftData | null;
  late: ShiftData | null;
}

export default function StackedMonthCalendar({
  username,
  isAdmin,
}: StackedMonthCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");
  const [shifts, setShifts] = useState<ShiftData[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [earlyComment, setEarlyComment] = useState("");
  const [lateComment, setLateComment] = useState("");
  const [holidayDates, setHolidayDates] = useState<Set<string>>(new Set());
  const [holidayNames, setHolidayNames] = useState<Map<string, string>>(
    new Map(),
  );

  useEffect(() => {
    fetchShifts();
    fetchHolidays(currentDate.getFullYear());
    fetchFeiertage(currentDate.getFullYear());
  }, []);

  /**
   * Lädt Berliner Schulferien von der externen API schulferien-api.de
   * Iteriert über Start-/Enddatum jeder Ferienperiode und fügt jeden Tag zum Set hinzu
   * Speichert Ferientage im holidayDates-Set und Feriennamen in holidayNames-Map
   */
  const fetchHolidays = async (year: number) => {
    try {
      // Fetch school holidays for Berlin from external API
      const res = await fetch(`https://schulferien-api.de/api/v1/${year}/BE`);
      const data = await res.json();
      const dates = new Set<string>();
      const names = new Map<string, string>();
      
      // Process each holiday period (start and end dates)
      for (const entry of data) {
        const start = new Date(entry.start);
        const end = new Date(entry.end);
        
        // Generate date string for each day in the holiday period
        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
          dates.add(key);
          names.set(key, entry.name_cp);
        }
      }
      
      // Update state with merged holiday dates and names
      setHolidayDates((prev) => {
        const merged = new Set(prev);
        dates.forEach((d) => merged.add(d));
        return merged;
      });
      setHolidayNames((prev) => {
        const merged = new Map(prev);
        names.forEach((v, k) => merged.set(k, v));
        return merged;
      });
    } catch (error) {
      // Log error if API request fails
      console.error("Failed to fetch holidays:", error);
    }
  };

  /**
   * Lädt Berliner Feiertage von der externen API api-feiertage.de
   * Filtert nach Berlin (be=1) oder bundesweiten Feiertagen (all_states=1)
   * Speichert Feiertage im holidayDates-Set und Feiertag-Namen in holidayNames-Map
   */
  const fetchFeiertage = async (year: number) => {
    try {
      // Fetch German public holidays for Berlin from external API
      const res = await fetch(
        `https://get.api-feiertage.de?years=${year}&states=be`,
      );
      const data = await res.json();
      
      // Check if API response is successful
      if (data.status === "success" && data.feiertage) {
        const dates = new Set<string>();
        const names = new Map<string, string>();
        
        // Filter holidays that apply to Berlin or all states
        for (const ft of data.feiertage) {
          if (ft.be === "1" || ft.all_states === "1") {
            dates.add(ft.date);
            names.set(ft.date, ft.fname);
          }
        }
        
        // Update state with merged holiday dates and names
        setHolidayDates((prev) => {
          const merged = new Set(prev);
          dates.forEach((d) => merged.add(d));
          return merged;
        });
        setHolidayNames((prev) => {
          const merged = new Map(prev);
          names.forEach((v, k) => merged.set(k, v));
          return merged;
        });
      }
    } catch (error) {
      // Log error if API request fails
      console.error("Failed to fetch Feiertage:", error);
    }
  };

  /**
   * Lädt alle Schichtdaten von der geschützten /api/shifts Route
   * Mappt die DB-Antwort auf das ShiftData-Interface
   * Setzt loading-State während des Ladens
   */
  const fetchShifts = async () => {
    try {
      setLoading(true);
      // Fetch shifts from API
      const response = await fetch("/api/shifts");

      // Check if response is successful
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      // Map API response to ShiftData format
      const mappedShifts: ShiftData[] = data.map((shift: any) => ({
        id: shift.id,
        date: shift.date,
        late: shift.late ? true : false,
        firstName: shift.firstName || null,
        secondName: shift.secondName || null,
        thirdName: shift.thirdName || null,
        shiftcomment: shift.shiftcomment || null,
      }));

      setShifts(mappedShifts);
    } catch (error) {
      // Log error if API request fails
      console.error("Failed to fetch shifts:", error);
    } finally {
      // Always set loading to false after request
      setLoading(false);
    }
  };

  const monthNames = [
    "Januar",
    "Februar",
    "März",
    "April",
    "Mai",
    "Juni",
    "Juli",
    "August",
    "September",
    "Oktober",
    "November",
    "Dezember",
  ];

  const dayNames = ["Mo", "Di", "Mi", "Do", "Fr"];

  /**
   * Berechnet alle Tags des aktuellen Monats gruppiert nach Wochen
   * Berücksichtigt nur Wochentage (Mo-Fr)
   * Füllt Wochen mit null auf, wenn weniger als 5 Tage vorhanden sind
   * 
   * @returns Array von Wochen, jede Woche ist ein Array von Tagen (oder null)
   */
  const getDaysInMonth = (date: Date): (number | null)[][] => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();

    const weeks: (number | null)[][] = [];
    let currentWeek: (number | null)[] = [];

    // Für jeden Tag im Monat
    for (let day = 1; day <= daysInMonth; day++) {
      const dayDate = new Date(year, month, day);
      const dayOfWeek = dayDate.getDay(); // 0 = Sonntag, 1 = Montag, ..., 6 = Samstag

      // Nur Wochentage (Montag bis Freitag)
      if (dayOfWeek >= 1 && dayOfWeek <= 5) {
        // Wenn neue Woche beginnt (Montag), aktuelle Woche speichern
        if (dayOfWeek === 1 && currentWeek.length > 0) {
          // Auffüllen mit null falls Woche nicht voll
          while (currentWeek.length < 5) {
            currentWeek.push(null);
          }
          weeks.push(currentWeek);
          currentWeek = [];
        }

        // Am Anfang des Monats ggf. mit null auffüllen
        if (currentWeek.length === 0 && dayOfWeek > 1) {
          for (let i = 1; i < dayOfWeek; i++) {
            currentWeek.push(null);
          }
        }

        currentWeek.push(day);
      }
    }

    // Letzte Woche hinzufügen
    if (currentWeek.length > 0) {
      while (currentWeek.length < 5) {
        currentWeek.push(null);
      }
      weeks.push(currentWeek);
    }

    return weeks;
  };

  /**
   * Prüft, ob der angegebene Tag das heutige Datum ist
   * Vergleicht Tag, Monat und Jahr mit aktuellem Datum
   * 
   * @param day Tag des Monats oder null
   * @returns true wenn Tag = heute ist, sonst false
   */
  const isToday = (day: number | null) => {
    if (!day) return false;
    const today = new Date();
    return (
      day === today.getDate() &&
      currentDate.getMonth() === today.getMonth() &&
      currentDate.getFullYear() === today.getFullYear()
    );
  };

  /**
   * Formatiert ein Datum im YYYY-MM-DD Format
   * Verwendet das aktuell angezeigte Monat-Jahr plus übergebenen Tag
   * 
   * @param day Tag des Monats
   * @returns Formatiertes Datum als String (YYYY-MM-DD)
   */
  const formatDate = (day: number): string => {
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, "0");
    const dayStr = String(day).padStart(2, "0");
    return `${year}-${month}-${dayStr}`;
  };

  /**
   * Sucht die Früh- und Spätschicht für ein bestimmtes Datum
   * Konvertiert shift.date ins YYYY-MM-DD Format zum Vergleich
   * 
   * @param dateStr Datum im Format YYYY-MM-DD
   * @returns Objekt mit Früh- und Spätschicht für das Datum (oder null)
   */
  const getShiftsForDate = (dateStr: string): DayShifts => {
    const earlyShift = shifts.find((shift) => {
      const shiftDate = new Date(shift.date);
      const shiftDateStr = `${shiftDate.getFullYear()}-${String(shiftDate.getMonth() + 1).padStart(2, "0")}-${String(shiftDate.getDate()).padStart(2, "0")}`;
      return shiftDateStr === dateStr && !shift.late;
    });

    const lateShift = shifts.find((shift) => {
      const shiftDate = new Date(shift.date);
      const shiftDateStr = `${shiftDate.getFullYear()}-${String(shiftDate.getMonth() + 1).padStart(2, "0")}-${String(shiftDate.getDate()).padStart(2, "0")}`;
      return shiftDateStr === dateStr && shift.late;
    });

    return {
      date: dateStr,
      early: earlyShift || null,
      late: lateShift || null,
    };
  };

  /**
   * Zählt die Anzahl belegter Plätze einer Schicht
   * Prüft firstName, secondName, thirdName auf Nicht-null-Werte
   * 
   * @param shift Schichtdaten oder null
   * @returns Anzahl der belegten Plätze (0-3)
   */
  const getFilledCount = (shift: ShiftData | null): number => {
    if (!shift) return 0;
    return [shift.firstName, shift.secondName, shift.thirdName].filter(Boolean)
      .length;
  };

  /**
   * Bestimmt den Status eines Tages basierend auf Schäftigung
   * 'full': beide Schichten voll (3+3), 'partial': beide mind. 2 Personen, 'empty': sonst
   * 
   * @param day Tag des Monats oder null
   * @returns Status-String: 'full' | 'partial' | 'empty'
   */
  const getDayStatus = (day: number | null): "full" | "partial" | "empty" => {
    if (!day) return "empty";
    const dateStr = formatDate(day);
    const dayShifts = getShiftsForDate(dateStr);
    const earlyCount = getFilledCount(dayShifts.early);
    const lateCount = getFilledCount(dayShifts.late);

    // Beide Schichten komplett voll (3 Personen)
    if (earlyCount >= 3 && lateCount >= 3) return "full";
    // Beide Schichten genügend voll (mindestens 2 Personen)
    if (earlyCount >= 2 && lateCount >= 2) return "partial";
    // Noch nicht ausreichend besetzt
    return "empty";
  };

  /**
   * Navigiert zum vorherigen Monat
   * Lädt ggf. Ferien/Feiertage für das neue Jahr
   */
  const previousMonth = () => {
    const newDate = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth() - 1,
    );
    setCurrentDate(newDate);
    if (
      !Array.from(holidayDates).some((d) =>
        d.startsWith(String(newDate.getFullYear())),
      )
    ) {
      fetchHolidays(newDate.getFullYear());
      fetchFeiertage(newDate.getFullYear());
    }
  };

  /**
   * Navigiert zum nächsten Monat
   * Lädt ggf. Ferien/Feiertage für das neue Jahr
   */
  const nextMonth = () => {
    const newDate = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth() + 1,
    );
    setCurrentDate(newDate);
    if (
      !Array.from(holidayDates).some((d) =>
        d.startsWith(String(newDate.getFullYear())),
      )
    ) {
      fetchHolidays(newDate.getFullYear());
      fetchFeiertage(newDate.getFullYear());
    }
  };

  /**
   * Öffnet das Modal zum Bearbeiten einer Schicht
   * Lädt die Kommentare aus der Datenbank wenn vorhanden
   * 
   * @param day Tag des Monats oder null
   */
  const handleDayClick = (day: number | null) => {
    if (!day) return;
    const dateStr = formatDate(day);
    setSelectedDate(dateStr);
    const dayShifts = getShiftsForDate(dateStr);
    setEarlyComment(dayShifts.early?.shiftcomment || "");
    setLateComment(dayShifts.late?.shiftcomment || "");
    setShowEditModal(true);
  };

  /**
   * Trägt den aktuellen Benutzer in einen Schicht-Slot ein
   * Holt zuerst die User-ID über check-session, sendet dann an /api/eintragen
   * Aktualisiert Schichtdaten nach Erfolg
   * 
   * @param slot Slot-Typ: 'first' | 'second' | 'third'
   * @param isLate Schicht-Typ: true = Spätschicht, false = Frühschicht
   */
  const handleEintragen = async (
    slot: "first" | "second" | "third",
    isLate: boolean,
  ) => {
    setSaving(true);
    try {
      const sessionResponse = await fetch("/api/check-session/");
      const sessionData = await sessionResponse.json();
      const uid = sessionData.user.id;

      await fetch("/api/eintragen", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          uid,
          kennzeichnung: slot,
          date: selectedDate,
          late: isLate,
        }),
      });

      await fetchShifts();
    } catch (error) {
      console.error("Eintragen failed:", error);
    } finally {
      setSaving(false);
    }
  };

  /**
   * Trägt den aktuellen Benutzer aus einem Schicht-Slot aus
   * Sendet an /api/austragen und aktualisiert Schichtdaten nach Erfolg
   * 
   * @param slot Slot-Typ: 'first' | 'second' | 'third'
   * @param isLate Schicht-Typ: true = Spätschicht, false = Frühschicht
   */
  const handleAustragen = async (
    slot: "first" | "second" | "third",
    isLate: boolean,
  ) => {
    setSaving(true);
    try {
      await fetch("/api/austragen", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          kennzeichnung: slot,
          date: selectedDate,
          late: isLate,
        }),
      });

      await fetchShifts();
    } catch (error) {
      console.error("Austragen failed:", error);
    } finally {
      setSaving(false);
    }
  };

  /**
   * Speichert den Kommentar für eine Schicht
   * Sendet an /api/shift-comment und aktualisiert Daten nach Erfolg
   * 
   * @param isLate Schicht-Typ: true = Spätschicht, false = Frühschicht
   */
  const handleSaveComment = async (isLate: boolean) => {
    setSaving(true);
    try {
      await fetch("/api/shift-comment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: selectedDate,
          late: isLate,
          comment: isLate ? lateComment : earlyComment,
        }),
      });

      await fetchShifts();
    } catch (error) {
      console.error("Save comment failed:", error);
    } finally {
      setSaving(false);
    }
  };

  /**
   * Bestimmt das Status-Label und die Farbe basierend auf belegten Plätzen
   * Färbe gibt visuelles Feedback: Grün=voll, Orange=beinahe, Gelb=1, Grau=leer
   * 
   * @param count Anzahl belegter Plätze (0-3)
   * @returns Objekt mit label ("Voll"|"Fast voll"|etc) und Farb-Tailwind-Klasse
   */
  const getShiftStatus = (count: number): { label: string; color: string } => {
    if (count >= 3) return { label: "Voll", color: "bg-green-500" };
    if (count === 2) return { label: "Fast voll", color: "bg-orange-400" };
    if (count === 1) return { label: "1/3", color: "bg-yellow-400" };
    return { label: "Frei", color: "bg-gray-300" };
  };

  const weeks = getDaysInMonth(currentDate);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-2 sm:p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 md:p-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-6 md:mb-8">
            <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-800">
              {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
            </h2>
            <div className="flex gap-2">
              <button
                onClick={previousMonth}
                className="p-2 sm:p-2.5 hover:bg-slate-100 rounded-lg transition-colors"
                aria-label="Vorheriger Monat"
              >
                <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 text-slate-600" />
              </button>
              <button
                onClick={nextMonth}
                className="p-2 sm:p-2.5 hover:bg-slate-100 rounded-lg transition-colors"
                aria-label="Nächster Monat"
              >
                <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6 text-slate-600" />
              </button>
            </div>
          </div>

          {/* Day names - nur Wochentage */}
          <div className="grid grid-cols-5 gap-1 sm:gap-2 mb-3 sm:mb-4">
            {dayNames.map((day) => (
              <div
                key={day}
                className="text-center text-xs sm:text-sm font-semibold py-2 text-slate-500"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar days - nur Wochentage */}
          {loading ? (
            <div className="text-center py-12">
              <p className="text-gray-600">Laden...</p>
            </div>
          ) : (
            <div className="space-y-1 sm:space-y-2">
              {weeks.map((week, weekIndex) => (
                <div
                  key={weekIndex}
                  className="grid grid-cols-5 gap-1 sm:gap-2"
                >
                  {week.map((day, dayIndex) => {
                    const status = getDayStatus(day);
                    const dateStr = day ? formatDate(day) : "";
                    const isHoliday = day ? holidayDates.has(dateStr) : false;
                    const holidayName = day
                      ? holidayNames.get(dateStr)
                      : undefined;
                    return (
                      <div
                        key={dayIndex}
                        onClick={() => !isHoliday && handleDayClick(day)}
                        title={
                          isHoliday && holidayName
                            ? `🏖️ ${holidayName}`
                            : undefined
                        }
                        className={`
                          aspect-square flex items-center justify-center rounded-lg
                          text-base sm:text-lg md:text-xl font-semibold
                          transition-all duration-200
                          ${!day ? "invisible" : ""}
                          ${day && isHoliday ? "bg-gray-300 text-gray-500 cursor-default" : ""}
                          ${day && !isHoliday ? "cursor-pointer hover:scale-105 hover:shadow-lg" : ""}
                          ${day && !isHoliday && status === "full" ? "bg-green-500 text-white hover:bg-green-600" : ""}
                          ${day && !isHoliday && status === "partial" ? "bg-yellow-400 text-white hover:bg-yellow-500" : ""}
                          ${day && !isHoliday && status === "empty" ? "bg-red-500 text-white hover:bg-red-600" : ""}
                          ${isToday(day) ? "ring-2 sm:ring-4 ring-blue-400" : ""}
                        `}
                      >
                        {day}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}

          {/* Legende */}
          <div className="mt-4 sm:mt-6 p-3 sm:p-4 bg-slate-50 rounded-lg border border-slate-200">
            <div className="flex flex-col gap-2">
              <div className="font-semibold text-sm sm:text-base text-slate-700">
                ℹ️ Legende:
              </div>
              <div className="flex flex-wrap gap-3 text-xs sm:text-sm">
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded bg-green-500"></span>
                  <span className="text-slate-600">Voll besetzt (3+3)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded bg-yellow-400"></span>
                  <span className="text-slate-600">genügend voll (2+2)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded bg-red-500"></span>
                  <span className="text-slate-600">Noch offen</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded bg-gray-300"></span>
                  <span className="text-slate-600">🏖️ Schulferien Berlin</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal - Schicht eintragen */}
      {showEditModal && (
        <div className="fixed inset-0 backdrop-blur-md bg-black/30 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex justify-between items-center p-4 border-b">
              <h3 className="text-lg font-bold">
                Schicht eintragen -{" "}
                {selectedDate &&
                  new Date(selectedDate).toLocaleDateString("de-DE", {
                    weekday: "long",
                    day: "2-digit",
                    month: "long",
                  })}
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
                    <div
                      className={`rounded-lg p-4 ${earlyCount >= 3 ? "bg-green-50 border-2 border-green-300" : earlyCount === 2 ? "bg-orange-50 border border-orange-200" : "bg-yellow-50"}`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-bold text-yellow-700">
                          {" "}
                          Frühschicht
                        </h4>
                        <span
                          className={`px-2 py-1 rounded text-xs text-white ${earlyStatus.color}`}
                        >
                          {earlyCount}/3 - {earlyStatus.label}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {(["first", "second", "third"] as const).map(
                          (slot, idx) => {
                            const nameKey = `${slot}Name` as
                              | "firstName"
                              | "secondName"
                              | "thirdName";
                            const name = dayShifts.early?.[nameKey];
                            const isFull = earlyCount >= 3;
                            const isOwnName =
                              name?.toLowerCase() === username.toLowerCase();
                            const slotLabel =
                              idx === 0 ? "Einkauf" : `Slot ${idx + 1}`;
                            return (
                              <div
                                key={slot}
                                className="flex items-center justify-between"
                              >
                                <span className="text-sm text-gray-600">
                                  {slotLabel}:
                                </span>
                                {name ? (
                                  <div className="flex items-center gap-2">
                                    <span
                                      className={`px-3 py-1 rounded-md text-sm font-medium ${isOwnName ? "bg-yellow-200 text-yellow-900 ring-2 ring-yellow-400" : "bg-yellow-100 text-yellow-800"}`}
                                    >
                                      {name}
                                    </span>
                                    {isOwnName && (
                                      <button
                                        onClick={() =>
                                          handleAustragen(slot, false)
                                        }
                                        disabled={saving}
                                        className="px-2 py-1 rounded-md text-xs font-medium text-red-600 border border-red-300 hover:bg-red-50 transition-colors disabled:opacity-50"
                                      >
                                        ✕
                                      </button>
                                    )}
                                  </div>
                                ) : isFull ? (
                                  <span className="px-3 py-1 text-gray-400 text-sm">
                                    -
                                  </span>
                                ) : (
                                  <button
                                    onClick={() => handleEintragen(slot, false)}
                                    disabled={saving}
                                    className="px-3 py-1 rounded-md text-sm font-medium text-white bg-yellow-500 hover:bg-yellow-600 transition-colors disabled:opacity-50"
                                  >
                                    {saving ? "..." : "Eintragen"}
                                  </button>
                                )}
                              </div>
                            );
                          },
                        )}
                      </div>
                      {earlyCount >= 3 && (
                        <p className="text-green-600 text-sm mt-3 font-medium">
                          ✓ Schicht ist voll besetzt!
                        </p>
                      )}
                      {earlyCount === 2 && (
                        <p className="text-orange-600 text-sm mt-3">
                          Noch 1 Platz verfügbar (genügend voll)
                        </p>
                      )}
                      {/* Kommentar */}
                      <div className="mt-3 pt-3 border-t border-yellow-200">
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Kommentar:
                        </label>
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
                          {saving ? "Speichern..." : "Kommentar speichern"}
                        </button>
                      </div>
                    </div>

                    {/* Spätschicht */}
                    <div
                      className={`rounded-lg p-4 ${lateCount >= 3 ? "bg-green-50 border-2 border-green-300" : lateCount === 2 ? "bg-orange-50 border border-orange-200" : "bg-indigo-50"}`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-bold text-indigo-700">
                          {" "}
                          Spätschicht
                        </h4>
                        <span
                          className={`px-2 py-1 rounded text-xs text-white ${lateStatus.color}`}
                        >
                          {lateCount}/3 - {lateStatus.label}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {(["first", "second", "third"] as const).map(
                          (slot, idx) => {
                            const nameKey = `${slot}Name` as
                              | "firstName"
                              | "secondName"
                              | "thirdName";
                            const name = dayShifts.late?.[nameKey];
                            const isFull = lateCount >= 3;
                            const isOwnName =
                              name?.toLowerCase() === username.toLowerCase();
                            const slotLabel =
                              idx === 0 ? "Slot 1" : `Slot ${idx + 1}`;
                            return (
                              <div
                                key={slot}
                                className="flex items-center justify-between"
                              >
                                <span className="text-sm text-gray-600">
                                  {slotLabel}:
                                </span>
                                {name ? (
                                  <div className="flex items-center gap-2">
                                    <span
                                      className={`px-3 py-1 rounded-md text-sm font-medium ${isOwnName ? "bg-indigo-200 text-indigo-900 ring-2 ring-indigo-400" : "bg-indigo-100 text-indigo-800"}`}
                                    >
                                      {name}
                                    </span>
                                    {isOwnName && (
                                      <button
                                        onClick={() =>
                                          handleAustragen(slot, true)
                                        }
                                        disabled={saving}
                                        className="px-2 py-1 rounded-md text-xs font-medium text-red-600 border border-red-300 hover:bg-red-50 transition-colors disabled:opacity-50"
                                      >
                                        ✕
                                      </button>
                                    )}
                                  </div>
                                ) : isFull ? (
                                  <span className="px-3 py-1 text-gray-400 text-sm">
                                    -
                                  </span>
                                ) : (
                                  <button
                                    onClick={() => handleEintragen(slot, true)}
                                    disabled={saving}
                                    className="px-3 py-1 rounded-md text-sm font-medium text-white bg-indigo-500 hover:bg-indigo-600 transition-colors disabled:opacity-50"
                                  >
                                    {saving ? "..." : "Eintragen"}
                                  </button>
                                )}
                              </div>
                            );
                          },
                        )}
                      </div>
                      {lateCount >= 3 && (
                        <p className="text-green-600 text-sm mt-3 font-medium">
                          ✓ Schicht ist voll besetzt!
                        </p>
                      )}
                      {lateCount === 2 && (
                        <p className="text-orange-600 text-sm mt-3">
                          Noch 1 Platz verfügbar (genügend voll)
                        </p>
                      )}
                      {/* Kommentar */}
                      <div className="mt-3 pt-3 border-t border-indigo-200">
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Kommentar:
                        </label>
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
                          {saving ? "Speichern..." : "Kommentar speichern"}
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
