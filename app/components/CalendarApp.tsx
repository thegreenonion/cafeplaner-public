"use client";

import { useState, useEffect } from "react";

/**
 * CalendarApp ComponentProps Interface — Eigenschaften für die Kalender-Komponente
 */
interface CalendarAppProps {
  username: string;
  onLogout: () => void;
}

/**
 * Event Interface — Datenstruktur für einen Kalender-Termin
 */
interface Event {
  id: string;
  date: string;
  title: string;
  description: string;
  color: string;
}

/**
 * Farb-Mapping für Events — Jeweils Hintergrund, Text und Rand-Farben definiert
 */
const colorMap: Record<string, { bg: string; text: string; border: string }> = {
  primary: { bg: 'bg-blue-500', text: 'text-blue-500', border: 'border-blue-500' },
  success: { bg: 'bg-green-500', text: 'text-green-500', border: 'border-green-500' },
  danger: { bg: 'bg-red-500', text: 'text-red-500', border: 'border-red-500' },
  warning: { bg: 'bg-yellow-500', text: 'text-yellow-500', border: 'border-yellow-500' },
  info: { bg: 'bg-cyan-500', text: 'text-cyan-500', border: 'border-cyan-500' },
  secondary: { bg: 'bg-gray-500', text: 'text-gray-500', border: 'border-gray-500' },
};

export default function CalendarApp({ username, onLogout }: CalendarAppProps) {
  // ===== STATE-VARIABLEN =====
  /** Aktuell angezeigte Datum (zum Navigieren zwischen Monaten) */
  const [currentDate, setCurrentDate] = useState(new Date());
  /** Liste aller Kalender-Events */
  const [events, setEvents] = useState<Event[]>([]);
  /** Modal-Sichtbarkeit für Event-Hinzufügen */
  const [showModal, setShowModal] = useState(false);
  /** Ausgewähltes Datum für neues Event */
  const [selectedDate, setSelectedDate] = useState<string>("");
  /** Titel des neuen Events */
  const [eventTitle, setEventTitle] = useState("");
  /** Beschreibung des neuen Events */
  const [eventDescription, setEventDescription] = useState("");
  /** Farbe des neuen Events */
  const [eventColor, setEventColor] = useState("primary");

  // ===== INITIALES LADEN =====
  /** Laden der Schichtdaten beim ersten Render */
  useEffect(() => {
    const fetchShifts = async () => {
      try {
        const response = await fetch('/api/shifts');
        const shifts = await response.json();
        // Map shifts to events format
        const mappedEvents = shifts.map((shift: any) => ({
          id: shift.id?.toString(),
          date: shift.date,
          title: shift.title || 'Schicht',
          description: shift.description || '',
          color: shift.color || 'primary'
        }));
        // Set the fetched events to state
        setEvents(mappedEvents);
      } catch (error) {
        console.error('Failed to fetch shifts:', error);
      }
    };
    fetchShifts();
  }, []);

  const monthNames = [
    "Januar", "Februar", "März", "April", "Mai", "Juni",
    "Juli", "August", "September", "Oktober", "November", "Dezember"
  ];

  const daysOfWeek = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

  /**
   * Berechnet die Anzahl der Tage im angegebenen Monat
   * 
   * @param date Das Datum mit dem gewünschten Monat/Jahr
   * @returns Anzahl der Tage im Monat
   */
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    return new Date(year, month + 1, 0).getDate();
  };

  /**
   * Ermittelt den ersten Wochentag des Monats (1=Montag, 7=Sonntag)
   * 
   * @param date Das Datum mit dem gewünschten Monat/Jahr
   * @returns Wochentag als Zahl (1-7)
   */
  const getFirstDayOfMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    return firstDay === 0 ? 7 : firstDay;
  };

  /**
   * Navigiert zum vorherigen Monat
   */
  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  /**
   * Navigiert zum nächsten Monat
   */
  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  /**
   * Setzt das Datum auf heute zurück
   */
  const today = () => {
    setCurrentDate(new Date());
  };

  /**
   * Formatiert ein Datum im YYYY-MM-DD Format
   * 
   * @param year Jahr
   * @param month Monat (0-11)
   * @param day Tagesnumãer
   * @returns Formatiertes Datum als String
   */
  const formatDate = (year: number, month: number, day: number) => {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  };

  /**
   * Öffnet das Modal zum Hinzufügen eines Events für einen bestimmten Tag
   * 
   * @param day Tagesnumãer
   */
  const handleDayClick = (day: number) => {
    const dateStr = formatDate(currentDate.getFullYear(), currentDate.getMonth(), day);
    setSelectedDate(dateStr);
    setShowModal(true);
  };

  /**
   * Fügt ein neues Event hinzu wenn Titel vorhanden ist
   * Generiert eindeutige ID und speichert Event im State
   * Setzt Formularfelder zurück nach Erfolg
   */
  const handleAddEvent = () => {
    if (eventTitle.trim()) {
      const newEvent: Event = {
        id: Date.now().toString(),
        date: selectedDate,
        title: eventTitle,
        description: eventDescription,
        color: eventColor
      };
      setEvents([...events, newEvent]);
      setEventTitle("");
      setEventDescription("");
      setEventColor("primary");
      setShowModal(false);
    }
  };

  /**
   * Löscht ein Event anhand der Event-ID
   * 
   * @param eventId Eindeutige Event-ID
   */
  const handleDeleteEvent = (eventId: string) => {
    setEvents(events.filter(e => e.id !== eventId));
  };

  /**
   * Sucht alle Events für ein bestimmtes Datum
   * 
   * @param dateStr Datum im Format YYYY-MM-DD
   * @returns Array von Events für das Datum
   */
  const getEventsForDate = (dateStr: string) => {
    return events.filter(e => e.date === dateStr);
  };

  /**
   * Prüft, ob der angegebene Tag das heutige Datum ist
   * 
   * @param day Tagesnumãer
   * @returns true wenn Tag = heute, sonst false
   */
  const isToday = (day: number) => {
    const today = new Date();
    return day === today.getDate() &&
           currentDate.getMonth() === today.getMonth() &&
           currentDate.getFullYear() === today.getFullYear();
  };

  const renderCalendar = () => {
    const daysInMonth = getDaysInMonth(currentDate);
    const firstDay = getFirstDayOfMonth(currentDate);
    const days = [];

    // Leere Zellen vor dem ersten Tag
    for (let i = 1; i < firstDay; i++) {
      days.push(
        <div key={`empty-${i}`} className="aspect-square bg-gray-100 rounded"></div>
      );
    }

    // Tage des Monats
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = formatDate(currentDate.getFullYear(), currentDate.getMonth(), day);
      const dayEvents = getEventsForDate(dateStr);
      const isTodayDate = isToday(day);

      days.push(
        <div
          key={day}
          className={`aspect-square border rounded p-2 cursor-pointer transition-all hover:bg-gray-50 hover:shadow-md min-h-[80px] sm:min-h-[60px] ${
            isTodayDate ? 'bg-blue-50 border-2 border-blue-500 font-bold' : 'bg-white border-gray-300'
          }`}
          onClick={() => handleDayClick(day)}
        >
          <div className="text-sm sm:text-xs font-medium">{day}</div>
          {dayEvents.length > 0 && (
            <div className="flex flex-wrap gap-0.5 mt-1">
              {dayEvents.map(event => (
                <span 
                  key={event.id} 
                  className={`text-xs px-1 py-0.5 rounded text-white ${colorMap[event.color].bg}`}
                  title={event.title}
                >
                  •
                </span>
              ))}
            </div>
          )}
        </div>
      );
    }

    return days;
  };

  const upcomingEvents = events
    .filter(e => new Date(e.date) >= new Date(new Date().setHours(0, 0, 0, 0)))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 5);

  return (
    <div className="min-h-screen bg-gray-100 py-4 sm:py-6">
      <div className="container mx-auto px-4 max-w-7xl">
        {/* Header mit Logout */}
        <div className="flex justify-between items-center mb-6">
          <div className="bg-green-500 text-white px-4 py-2 rounded-lg text-base font-medium">
            ✓ {username}
          </div>
          <button 
            className="px-4 py-2 border border-red-500 text-red-500 rounded-lg hover:bg-red-500 hover:text-white transition-colors"
            onClick={onLogout}
          >
            Abmelden
          </button>
        </div>

        {/* Titel */}
        <div className="text-center mb-8">
          <h1 className="text-4xl sm:text-3xl font-bold text-blue-600 mb-2">📅 Kalender-App</h1>
          <p className="text-gray-600">Verwalte deine Termine</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Kalender */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-md p-6">
              {/* Kalender Navigation */}
              <div className="flex justify-between items-center mb-6">
                <button 
                  className="px-4 py-2 border border-blue-500 text-blue-500 rounded-lg hover:bg-blue-500 hover:text-white transition-colors"
                  onClick={previousMonth}
                >
                  ← Zurück
                </button>
                <div className="text-center">
                  <h3 className="text-xl font-bold">
                    {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                  </h3>
                  <button 
                    className="text-blue-500 text-sm hover:underline"
                    onClick={today}
                  >
                    Heute
                  </button>
                </div>
                <button 
                  className="px-4 py-2 border border-blue-500 text-blue-500 rounded-lg hover:bg-blue-500 hover:text-white transition-colors"
                  onClick={nextMonth}
                >
                  Vor →
                </button>
              </div>

              {/* Wochentage */}
              <div className="grid grid-cols-7 gap-1 mb-2">
                {daysOfWeek.map(day => (
                  <div key={day} className="text-center font-bold text-gray-600 p-2">
                    {day}
                  </div>
                ))}
              </div>

              {/* Kalender Grid */}
              <div className="grid grid-cols-7 gap-1">
                {renderCalendar()}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Anstehende Events */}
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              <div className="bg-blue-500 text-white p-4">
                <h5 className="text-lg font-semibold">Anstehende Termine</h5>
              </div>
              <div className="p-4">
                {upcomingEvents.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">
                    Keine anstehenden Termine
                  </p>
                ) : (
                  <ul className="space-y-4">
                    {upcomingEvents.map(event => (
                      <li key={event.id} className="border-b pb-4 last:border-b-0 last:pb-0">
                        <div className="flex justify-between items-start gap-4">
                          <div className="flex-1">
                            <span 
                              className={`inline-block px-2 py-1 text-xs rounded text-white mb-2 ${colorMap[event.color].bg}`}
                            >
                              {new Date(event.date).toLocaleDateString('de-DE', {
                                day: '2-digit',
                                month: 'short'
                              })}
                            </span>
                            <div className="font-bold">{event.title}</div>
                            {event.description && (
                              <div className="text-sm text-gray-600 mt-1">{event.description}</div>
                            )}
                          </div>
                          <button
                            className="px-2 py-1 text-red-500 border border-red-500 rounded hover:bg-red-500 hover:text-white transition-colors text-sm"
                            onClick={() => handleDeleteEvent(event.id)}
                          >
                            ×
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Statistik */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h6 className="text-gray-600 mb-4">Statistik</h6>
              <div className="flex justify-around text-center">
                <div>
                  <div className="text-4xl font-bold text-blue-600">{events.length}</div>
                  <div className="text-sm text-gray-600">Gesamt</div>
                </div>
                <div>
                  <div className="text-4xl font-bold text-green-600">{upcomingEvents.length}</div>
                  <div className="text-sm text-gray-600">Anstehend</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Event hinzufügen Modal */}
      {showModal && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowModal(false)}
        >
          <div 
            className="bg-white rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex justify-between items-center p-6 border-b">
              <h2 className="text-xl font-semibold">Termin hinzufügen</h2>
              <button 
                className="text-gray-500 hover:text-black text-2xl w-8 h-8 flex items-center justify-center"
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <div>
                <label className="block mb-2 font-medium">Datum</label>
                <input
                  type="date"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                />
              </div>

              <div>
                <label className="block mb-2 font-medium">Titel *</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="z.B. Meeting mit Team"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  autoFocus
                />
              </div>

              <div>
                <label className="block mb-2 font-medium">Beschreibung</label>
                <textarea
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y min-h-[60px]"
                  rows={2}
                  placeholder="Optional"
                  value={eventDescription}
                  onChange={(e) => setEventDescription(e.target.value)}
                />
              </div>

              <div>
                <label className="block mb-2 font-medium">Farbe</label>
                <div className="flex gap-2">
                  {(['primary', 'success', 'danger', 'warning', 'info', 'secondary'] as const).map(color => (
                    <button
                      key={color}
                      className={`w-10 h-10 rounded-lg text-white font-bold transition-all ${colorMap[color].bg} ${
                        eventColor === color ? 'ring-4 ring-black' : ''
                      }`}
                      onClick={() => setEventColor(color)}
                    >
                      {eventColor === color && '✓'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end gap-2 p-6 border-t">
              <button 
                className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
                onClick={() => setShowModal(false)}
              >
                Abbrechen
              </button>
              <button 
                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                onClick={handleAddEvent}
              >
                Hinzufügen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}