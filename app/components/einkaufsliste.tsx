"use client";
import { useState } from "react";

/**
 * ShoppingItem Interface — Struktur eines Einkaufslistenartikels
 */
// Einkaufsliste Artikel Interface
interface ShoppingItem {
  id: number;
  name: string;
  icon: string;
  defaultAmount: string;
  amount: number;
}
/**
 * Einkaufsliste Komponente — Verwaltung von Einkaufsartikeln mit PDF-Export
 * Ermöglicht Mengenänderung, Löschen von Artikeln und PDF-Export
 */
// Einkaufsliste Component 
export default function Einkaufsliste() {
  // Initiale Artikelliste mit Mengen 0 
  const [items, setItems] = useState<ShoppingItem[]>([
    { id: 1, name: "Bananen", icon: "🍌", defaultAmount: "6er Pack", amount: 0 },
    { id: 2, name: "Äpfel", icon: "🍏", defaultAmount: "1,5kg", amount: 0 },
    { id: 3, name: "Obst nach Saison", icon: "🍑", defaultAmount: "", amount: 0 },
    { id: 4, name: "Tomaten", icon: "🍅", defaultAmount: "1-2kg", amount: 0 },
    { id: 5, name: "Paprika", icon: "🫑", defaultAmount: "", amount: 0 },
    { id: 6, name: "Eisbergsalat", icon: "🥬", defaultAmount: "", amount: 0 },
    { id: 7, name: "Gurke", icon: "🥒", defaultAmount: "", amount: 0 },
    { id: 8, name: "Basilikum/Schnittlauch", icon: "🌿", defaultAmount: "", amount: 0 },
    { id: 9, name: "Frischkäse Natur/Kräuter", icon: "🧈", defaultAmount: "2 Stück", amount: 0 },
    { id: 10, name: "Scheibenkäse", icon: "🧀", defaultAmount: "3 Packungen", amount: 0 },
    { id: 11, name: "Kräuterquark", icon: "🥛", defaultAmount: "1 Becher", amount: 0 },
    { id: 12, name: "Camembert/Brie", icon: "🧀", defaultAmount: "6 Stück", amount: 0 },
    { id: 13, name: "Mozzarella", icon: "🧀", defaultAmount: "15 Stück", amount: 0 },
    { id: 14, name: "Margarine", icon: "🧈", defaultAmount: "2 Packungen", amount: 0 },
    { id: 15, name: "Gr. Fleischsalat", icon: "🥗", defaultAmount: "1 Becher", amount: 0 },
    { id: 16, name: "Salami", icon: "🍖", defaultAmount: "3 Packungen", amount: 0 },
    { id: 17, name: "Buletten", icon: "🍔", defaultAmount: "1 Packung", amount: 0 },
    { id: 18, name: "Schinken o.ä.", icon: "🥓", defaultAmount: "2 Packungen", amount: 0 },
    { id: 19, name: "Wiener", icon: "🌭", defaultAmount: "je 20 Stück", amount: 0 },
    { id: 20, name: "Dürüm", icon: "🌯", defaultAmount: "4 Stück", amount: 0 },
    { id: 21, name: "Pizzabaguette/Pizza", icon: "🍕", defaultAmount: "6x6/8", amount: 0 },
    { id: 22, name: "Pesto", icon: "🫙", defaultAmount: "3 Gläser", amount: 0 },
    { id: 23, name: "Veganer Aufstrich", icon: "🥪", defaultAmount: "", amount: 0 },
    { id: 24, name: "Joghurt (Ecke/Milchreis)", icon: "🍮", defaultAmount: "6 Becher", amount: 0 },
    { id: 25, name: "Passierte Tomaten", icon: "🥫", defaultAmount: "2 Packungen", amount: 0 },
  ]);

  const [customItem, setCustomItem] = useState("");
  const [isExporting, setIsExporting] = useState(false);

  /**
   * Ändert die Menge eines Artikels um einen Betrag
   * Verhüdert negative Mengen (Minimum 0)
   * 
   * @param id Artikel-ID
   * @param change Mengenänderung (positive oder negative Zahl)
   */
  const updateAmount = (id: number, change: number) => {
    setItems(items.map(item => 
      item.id === id 
        ? { ...item, amount: Math.max(0, item.amount + change) }
        : item
    ));
  };

  /**
   * Fügt einen benutzerdefinierten Artikel zur Liste hinzu
   * Generiert eindeutige ID aus Timestamp
   * Setzt Menge auf 1 und Eingabefeld zurück
   */
  const addCustomItem = () => {
    if (customItem.trim() !== "") {
      const newItem: ShoppingItem = {
        id: Date.now(),
        name: customItem.trim(),
        icon: "📦",
        defaultAmount: "",
        amount: 1
      };
      setItems([...items, newItem]);
      setCustomItem("");
    }
  };
  /**
   * Entfernt einen Artikel aus der Liste
   * 
   * @param id Artikel-ID zu entfernen
   */
  const removeItem = (id: number) => {
    setItems(items.filter(item => item.id !== id));
  };
  /**
   * Setzt alle Artikelmengen auf 0 zurück
   */
  const resetAll = () => {
    setItems(items.map(item => ({ ...item, amount: 0 })));
  };
  /**
   * Exportiert die ausgewählten Artikel als PDF
   * Sendet POST-Request an /api/export-einkaufsliste
   * Lädt die generierte PDF-Datei herunter
   */
  const exportToPDF = async () => {
    setIsExporting(true);
    try {
      const selectedItems = items.filter(item => item.amount > 0);
      
      const response = await fetch('/api/export-einkaufsliste', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ items: selectedItems }),
      });

      if (!response.ok) {
        throw new Error('PDF-Export fehlgeschlagen');
      }
      // PDF herunterladen
      const blob = await response.blob(); // Antwort als B(inary)l(arge)ob(ject) erhalten
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Einkaufsliste_${new Date().toLocaleDateString('de-DE')}.pdf`;
      document.body.appendChild(a);
      a.click();
      
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Fehler beim PDF-Export:', error);
      alert('Fehler beim Erstellen der PDF. Bitte versuchen Sie es erneut.');
    } finally {
      setIsExporting(false);
    }
  };

  const selectedItems = items.filter(item => item.amount > 0);
  const totalItems = selectedItems.reduce((sum, item) => sum + item.amount, 0);
  // Rendern der Einkaufsliste UI
  return (
    <div className="w-full max-w-4xl mx-auto bg-white rounded-lg shadow-lg p-3 sm:p-4 md:p-6">
      {/* Header */}
      <div className="mb-4 sm:mb-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-4">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-800">🛒 Einkaufsliste</h2>
          <div className="flex items-center justify-between sm:justify-end gap-3">
            <div className="text-center sm:text-right">
              <div className="text-xs sm:text-sm text-gray-600">Artikel ausgewählt</div>
              <div className="text-xl sm:text-2xl font-bold text-blue-600">{totalItems}</div>
            </div>
            {selectedItems.length > 0 && (
              <button
                onClick={exportToPDF}
                disabled={isExporting}
                className="px-3 py-2 sm:px-6 sm:py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 active:scale-95 transition-all font-semibold flex items-center gap-1 sm:gap-2 disabled:bg-gray-400 disabled:cursor-not-allowed text-sm sm:text-base whitespace-nowrap shadow-sm"
              >
                {isExporting ? (
                  <>
                    <span className="animate-spin">⏳</span>
                    <span className="hidden sm:inline">Erstelle PDF...</span>
                    <span className="sm:hidden">PDF...</span>
                  </>
                ) : (
                  <>
                    <span>📄</span>
                    <span className="hidden sm:inline">Als PDF exportieren</span>
                    <span className="sm:hidden">PDF exportieren</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Zusammenfassung */}
      {selectedItems.length > 0 && (
        <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-blue-50 rounded-lg border-l-4 border-blue-500">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mb-3">
            <h3 className="font-semibold text-gray-800 text-sm sm:text-base">
              Ausgewählte Artikel ({selectedItems.length})
            </h3>
            <button
              onClick={resetAll}
              className="text-xs sm:text-sm text-red-600 hover:text-red-800 font-medium self-start sm:self-auto active:scale-95 transition-transform"
            >
              Alle zurücksetzen
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {selectedItems.map(item => (
              <div key={item.id} className="text-xs sm:text-sm text-gray-700 flex items-center gap-1">
                <span>{item.icon}</span>
                <span className="truncate">{item.name}</span>
                <span className="font-semibold whitespace-nowrap">({item.amount}x)</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Artikelliste */}
      <div className="grid gap-2 sm:gap-3 mb-4 sm:mb-6">
        {items.map(item => (
          <div
            key={item.id}
            className={`p-3 rounded-xl transition-all overflow-hidden ${
              item.amount > 0
                ? 'bg-green-50 border border-green-300 shadow-md shadow-green-100'
                : 'bg-white border border-gray-200 hover:border-gray-300 hover:shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between gap-2 w-full">
              {/* Linke Seite: Icon und Text */}
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <span className="text-2xl flex-shrink-0">{item.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-gray-800 text-sm truncate">
                    {item.name}
                  </div>
                  {item.defaultAmount && (
                    <div className="text-xs text-gray-600 truncate">
                      {item.defaultAmount}
                    </div>
                  )}
                </div>
              </div>

              {/* Rechte Seite: Buttons */}
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button
                  onClick={() => updateAmount(item.id, -1)}
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-red-400 text-white font-bold hover:bg-red-400 active:scale-90 transition-all disabled:bg-red-400 disabled:cursor-not-allowed text-xl touch-manipulation"
                  disabled={item.amount === 0}
                >
                    −
                </button>
                <div className="w-8 text-center font-bold text-lg text-gray-800">
                  {item.amount}
                </div>
                
                <button
                  onClick={() => updateAmount(item.id, 1)}
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-green-500 text-white font-bold hover:bg-green-600 active:scale-90 transition-all text-xl touch-manipulation"
                >
                    +
                </button>
                
                {item.id > 25 && (
                  <button
                    onClick={() => removeItem(item.id)}
                    className="ml-1 text-lg text-red-500 hover:text-red-700 active:scale-90 transition-transform touch-manipulation w-6 h-6 flex items-center justify-center"
                    title="Artikel entfernen"
                  >
                    🗑️
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Eigenen Artikel hinzufügen */}
      <div className="border-t pt-4 sm:pt-6">
        <h3 className="font-semibold text-gray-800 mb-3 text-sm sm:text-base">
          Eigenen Artikel hinzufügen
        </h3>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={customItem}
            onChange={(e) => setCustomItem(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && addCustomItem()}
            className="flex-1 border border-gray-300 rounded-lg px-3 sm:px-4 py-2 sm:py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base"
            placeholder="z.B. Mehl, Zucker, etc."
          />
          <button
            onClick={addCustomItem}
            className="w-full sm:w-auto px-4 sm:px-6 py-2 sm:py-2.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 active:scale-95 transition-all font-medium text-sm sm:text-base whitespace-nowrap touch-manipulation"
          >
            Hinzufügen
          </button>
        </div>
      </div>
    </div>
  );
}