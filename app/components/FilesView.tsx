"use client";
// Dateienansicht Komponente
import { useState, useRef, useEffect } from "react";

/**
 * FilesViewProps Interface — Properties für die Dateienansicht-Komponente
 */
// Dateienansicht Component Props Interface
interface FilesViewProps {
  username: string;
}
/**
 * UploadedFile Interface — Struktur einer hochgeladenen Datei oder eines Verzeichnisses
 */
// Hochgeladene Datei Interface
interface UploadedFile {
  id: string;
  name: string;
  filename: string;
  path: string;
  size: number;
  type: string;
  isDirectory: boolean;
  url: string | null;
  uploadDate: string;
}
/**
 * FilesView Komponente — Datei-Manager mit Upload-, Lösch- und Navigations-Funktionen
 */
// Dateienansicht Component
export default function FilesView({ username }: FilesViewProps) {
  // ===== STATE-VARIABLEN =====
  /** Liste aller Dateien und Ordner im aktuellen Pfad */ 
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [currentPath, setCurrentPath] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Dateien beim Laden und bei Pfadänderung abrufen
  useEffect(() => {
    fetchFiles(currentPath);
  }, [currentPath]);
  /**
   * Lädt die Liste der Dateien für einen bestimmten Pfad
   * Sendet GET-Request an /api/files mit encodeURIComponent(path)
   * 
   * @param path Aktueller Dateipfad (wird URL-kodiert übertragen)
   */
  const fetchFiles = async (path: string) => {
    try {
      const response = await fetch(
        `/api/files?path=${encodeURIComponent(path)}`
      );
      const data = await response.json();
      setFiles(data.files || []);
    } catch (error) {
      console.error("Fehler beim Laden der Dateien:", error);
    }
  };
  /**
   * Verarbeitet Datei-Uploads mit FormData
   * Sendet alle ausgewählten Dateien an /api/upload
   * Aktualisiert Dateiliste nach erfolgreicher Upload
   * 
   * @param selectedFiles FileList vom Input oder Drag-Drop
   */
  const handleFileSelect = async (selectedFiles: FileList | null) => {
    if (!selectedFiles || selectedFiles.length === 0) return;

    setIsUploading(true);
    const formData = new FormData();

    Array.from(selectedFiles).forEach((file) => {
      formData.append("files", file);
    });
    formData.append("path", currentPath);

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        setFiles((prev) => [...prev, ...data.files]);
      } else {
        alert("Fehler beim Hochladen der Dateien");
      }
    } catch (error) {
      console.error("Upload-Fehler:", error);
      alert("Fehler beim Hochladen der Dateien");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };
  /**
   * Erstellt einen neuen Ordner im aktuellen Pfad
   * Sendet POST-Request an /api/files mit Ordnername
   * Aktualisiert Dateiliste nach erfolgreicher Erstellung
   */
  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;

    setIsCreatingFolder(true);
    try {
      const response = await fetch("/api/files", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          folderName: newFolderName.trim(),
          currentPath: currentPath,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setFiles((prev) => [data.folder, ...prev]);
        setShowNewFolderModal(false);
        setNewFolderName("");
      } else {
        alert("Fehler beim Erstellen des Ordners");
      }
    } catch (error) {
      console.error("Fehler:", error);
      alert("Fehler beim Erstellen des Ordners");
    } finally {
      setIsCreatingFolder(false);
    }
  };

  /**
   * Navigiert in einen Ordner
   * 
   * @param folder Das Ordner-Objekt mit path-Property
   */
  const navigateToFolder = (folder: UploadedFile) => {
    setCurrentPath(folder.path);
  };

  /**
   * Navigiert einen Ordner nach oben (Parent-Verzeichnis)
   * Entfernt den letzten Pfad-Segment
   */
  const navigateUp = () => {
    const parts = currentPath.split("/").filter(Boolean);
    parts.pop();
    setCurrentPath(parts.join("/"));
  };
  /**
   * Navigiert zum Root-Verzeichnis (leerer Pfad)
   */
  const navigateToRoot = () => {
    setCurrentPath("");
  };
  /**
   * Generiert Breadcrumbs aus dem aktuellen Pfad
   * Teilt den Pfad in einzelne Segmente auf
   * 
   * @returns Array von Pfad-Segmenten
   */
  const getBreadcrumbs = () => {
    if (!currentPath) return [];
    return currentPath.split("/").filter(Boolean);
  };
  /**
   * Drag-Over Handler — Färbe und State beim Draggen über Drop-Zone
   * 
   * @param e Drag-Event
   */
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };
  /**
   * Drag-Leave Handler — Reset des Drag-State beim Verlassen
   * 
   * @param e Drag-Event
   */
  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelect(e.dataTransfer.files);
  };

  /**
   * Löscht eine Datei oder einen Ordner basierend auf Type
   * Zeigt Bestätigungs-Dialog, sendet DELETE-Request an /api/files
   * Aktualisiert Dateiliste nach erfolgreicher Löschung
   * 
   * @param file Das zu löschende Datei- oder Ordner-Objekt
   */
  const handleDeleteFile = async (file: UploadedFile) => {
    const itemType = file.isDirectory ? "Ordner" : "Datei";
    if (!confirm(`${itemType} "${file.name}" wirklich löschen?`)) return;

    try {
      const response = await fetch(
        `/api/files?filename=${encodeURIComponent(file.path)}&isFolder=${file.isDirectory}`,
        {
          method: "DELETE",
        }
      );

      if (response.ok) {
        setFiles((prev) => prev.filter((f) => f.id !== file.id));
      } else {
        alert(`Fehler beim Löschen: ${itemType}`);
      }
    } catch (error) {
      console.error("Fehler beim Löschen:", error);
      alert(`Fehler beim Löschen: ${itemType}`);
    }
  };

  /**
   * Formatiert Dateigröße in menschenlesbares Format (Bytes, KB, MB, GB)
   * 
   * @param bytes Dateigröße in Bytes
   * @returns Formatierte Größe als String
   */
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i];
  };
  /**
   * Bestimmt das Datei-Icon basierend auf MIME-Type und ob Verzeichnis
   * Gibt verschiedene Emojis für unterschiedliche Dateitypen zurück
   * 
   * @param type MIME-Type der Datei
   * @param isDirectory true wenn Ordner, false wenn Datei
   * @returns Emoji-Icon als String
   */
  const getFileIcon = (type: string, isDirectory: boolean) => {
    if (isDirectory) return "📁";
    if (type.startsWith("image/")) return "🖼️";
    if (type.startsWith("video/")) return "🎥";
    if (type.startsWith("audio/")) return "🎵";
    if (type.includes("pdf")) return "📄";
    if (type.includes("word") || type.includes("document")) return "📝";
    if (type.includes("sheet") || type.includes("excel")) return "📊";
    if (type.includes("zip") || type.includes("rar")) return "📦";
    return "📎";
  };
  // Rendern der Dateienansicht UI
  return (
    <div className="py-4 px-3 md:px-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2">📁 Dateien</h2>
        <p className="text-gray-600">Hochladen & Verwalten von Dateien</p>
      </div>

      {/* Breadcrumb Navigation */}
      <div className="bg-white rounded-lg shadow-md p-3 mb-4 flex items-center gap-2 flex-wrap">
        <button
          onClick={navigateToRoot}
          className={`px-2 py-1 rounded text-sm hover:bg-gray-100 ${
            !currentPath ? "font-bold text-blue-600" : "text-gray-600"
          }`}
        >
          🏠 Startseite
        </button>
        {getBreadcrumbs().map((part, index) => {
          const pathUpToHere = getBreadcrumbs()
            .slice(0, index + 1)
            .join("/");
          return (
            <span key={index} className="flex items-center gap-2">
              <span className="text-gray-400">/</span>
              <button
                onClick={() => setCurrentPath(pathUpToHere)}
                className={`px-2 py-1 rounded text-sm hover:bg-gray-100 ${
                  pathUpToHere === currentPath
                    ? "font-bold text-blue-600"
                    : "text-gray-600"
                }`}
              >
                {part}
              </button>
            </span>
          );
        })}
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 mb-4">
        <button
          onClick={() => setShowNewFolderModal(true)}
          className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md text-sm font-medium transition-colors"
        >
          📁 Neuer Ordner
        </button>
      </div>

      {/* New Folder Modal */}
      {showNewFolderModal && (
  <div className="fixed inset-0 bg-gradient-to-b from-white/30 via-white/20 to-white/10 backdrop-blur-md flex items-center justify-center p-4 z-50">
    <div className="bg-white/90 backdrop-blur-xl rounded-lg shadow-2xl border border-white/20 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
      <h3 className="text-xl font-bold mb-4">📁 Neuen Ordner erstellen</h3>
      <input
        type="text"
        value={newFolderName}
        onChange={(e) => setNewFolderName(e.target.value)}
        placeholder="Ordnername eingeben..."
        className="w-full px-4 py-2 border border-gray-300 rounded-md mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
        autoFocus
        onKeyDown={(e) => {
          if (e.key === "Enter") handleCreateFolder();
          if (e.key === "Escape") setShowNewFolderModal(false);
        }}
      />
      <div className="flex justify-end gap-3">
        <button
          onClick={() => {
            setShowNewFolderModal(false);
            setNewFolderName("");
          }}
          className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-md transition-colors"
        >
          Abbrechen
        </button>
        <button
          onClick={handleCreateFolder}
          disabled={!newFolderName.trim() || isCreatingFolder}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors disabled:opacity-50"
        >
          {isCreatingFolder ? "Erstelle..." : "Erstellen"}
        </button>
      </div>
    </div>
  </div>
)}
      

      {/* Upload Area */}
      <div
        className={`bg-white rounded-lg shadow-md p-4 mb-6 border-2 border-dashed transition-colors ${
          isDragging
            ? "border-blue-500 bg-blue-50"
            : "border-gray-300 hover:border-gray-400"
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📤</span>
            <div>
              <p className="font-medium text-gray-700">Dateien hochladen</p>
              <p className="text-xs text-gray-500">Hierher ziehen oder auswählen</p>
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={(e) => handleFileSelect(e.target.files)}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="px-4 py-2 rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {isUploading ? "Lädt..." : "Auswählen"}
          </button>
        </div>
      </div>

      {/* Files List */}
      {files.length > 0 ? (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="bg-gray-50 px-6 py-3 border-b">
            <strong>{files.length} Element(e)</strong>
          </div>
          <div className="divide-y">
            {files.map((file) => (
              <div
                key={file.id}
                className={`px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors ${
                  file.isDirectory ? "cursor-pointer" : ""
                }`}
                onClick={() => file.isDirectory && navigateToFolder(file)}
              >
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <span className="text-3xl">
                    {getFileIcon(file.type, file.isDirectory)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p
                      className={`font-medium truncate ${
                        file.isDirectory ? "text-blue-600" : ""
                      }`}
                    >
                      {file.name}
                    </p>
                    <p className="text-sm text-gray-500">
                      {file.isDirectory ? "Ordner" : formatFileSize(file.size)}{" "}
                      • {new Date(file.uploadDate).toLocaleString("de-DE")}
                    </p>
                  </div>
                </div>
                <div
                  className="flex items-center gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  {!file.isDirectory && file.url && (
                    <a
                      href={file.url}
                      download={file.name}
                      className="px-3 py-1 text-sm text-blue-600 hover:bg-blue-50 rounded transition-colors"
                    >
                      Download
                    </a>
                  )}
                  {file.isDirectory && (
                    <button
                      onClick={() => navigateToFolder(file)}
                      className="px-3 py-1 text-sm text-blue-600 hover:bg-blue-50 rounded transition-colors"
                    >
                      Öffnen
                    </button>
                  )}
                  <button
                    onClick={() => handleDeleteFile(file)}
                    className="px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded transition-colors"
                  >
                    Löschen
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <div className="mb-4 text-8xl opacity-30">📂</div>
          <h4 className="text-xl text-gray-600 mb-3">Keine Dateien</h4>
          <p className="text-gray-500">
            Laden Sie Ihre erste Datei hoch
          </p>
        </div>
      )}
    </div>
  );
}