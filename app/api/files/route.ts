import { NextRequest, NextResponse } from "next/server";
import { readdir, unlink, stat, mkdir, rmdir } from "fs/promises";
import path from "path";

// Liste aller hochgeladenen Dateien abrufen
export async function GET(request: NextRequest) {
  try {
    // Authentifizierung prüfen
    const sessionCookie = request.cookies.get("auth-token");
    if (!sessionCookie) {
      return NextResponse.json(
        { error: "Nicht authentifiziert" },
        { status: 401 }
      );
    }
      // Pfad aus Query-Parameter lesen
    const { searchParams } = new URL(request.url);
    const currentPath = searchParams.get("path") || "";

    // Pfad-Sicherheit: Verhindere Zugriff außerhalb des Upload-Verzeichnisses
    const uploadDir = path.join(process.cwd(), "uploads");
    const targetDir = path.join(uploadDir, currentPath);
    // Auflösen und Überprüfen des Pfads
    const resolvedTarget = path.resolve(targetDir);
    const resolvedUpload = path.resolve(uploadDir);
    if (!resolvedTarget.startsWith(resolvedUpload)) {
      return NextResponse.json({ error: "Ungültiger Pfad" }, { status: 400 });
    }
    // Verzeichnis erstellen, falls es nicht existiert
    try {
      await mkdir(uploadDir, { recursive: true });
      const files = await readdir(targetDir);

      const fileDetails = await Promise.all(
        files.map(async (filename) => {
          const filepath = path.join(targetDir, filename);
          const stats = await stat(filepath);
          const isDirectory = stats.isDirectory();

          let originalName = filename;
          if (!isDirectory) {
            const parts = filename.split("_");
            originalName = parts.slice(1).join("_") || filename;
          }

          const relativePath = currentPath
            ? `${currentPath}/${filename}`
            : filename;
            // Rückgabe der Dateidetails
          return {
            id: filename,
            name: originalName,
            filename: filename,
            path: relativePath,
            size: isDirectory ? 0 : stats.size,
            type: isDirectory ? "folder" : getFileType(filename),
            isDirectory: isDirectory,
            url: isDirectory
              ? null
              : `/api/download?file=${encodeURIComponent(relativePath)}`,
            uploadDate: stats.mtime.toISOString(),
          };
        })
      );

      // Sortieren: Ordner zuerst, dann Dateien
      fileDetails.sort((a, b) => {
        if (a.isDirectory && !b.isDirectory) return -1;
        if (!a.isDirectory && b.isDirectory) return 1;
        return a.name.localeCompare(b.name);
      });
      // Rückgabe der Dateiliste
      return NextResponse.json({
        files: fileDetails,
        currentPath: currentPath,
        parentPath: currentPath ? path.dirname(currentPath) : null,
      });
    } catch {
      return NextResponse.json({
        files: [],
        currentPath: "",
        parentPath: null,
      });
    }
  } catch (error) {
    console.error("Fehler beim Abrufen der Dateien:", error);
    return NextResponse.json(
      { error: "Fehler beim Abrufen der Dateien" },
      { status: 500 }
    );
  }
}

// Ordner erstellen
export async function POST(request: NextRequest) {
  try {
    const sessionCookie = request.cookies.get("auth-token");
    if (!sessionCookie) {
      return NextResponse.json(
        { error: "Nicht authentifiziert" },
        { status: 401 }
      );
    }

    const { folderName, currentPath = "" } = await request.json();

    if (!folderName || folderName.trim() === "") {
      return NextResponse.json(
        { error: "Kein Ordnername angegeben" },
        { status: 400 }
      );
    }

    const safeFolderName = folderName
      .replace(/[^a-zA-Z0-9äöüÄÖÜß\-_ ]/g, "_") //regex ;) für erlaubte Zeichen (!@# sind verboten)
      .trim();

    if (safeFolderName.length === 0) {
      return NextResponse.json(
        { error: "Ungültiger Ordnername" },
        { status: 400 }
      );
    }

    const uploadDir = path.join(process.cwd(), "uploads");
    const targetDir = path.join(uploadDir, currentPath, safeFolderName);

    const resolvedTarget = path.resolve(targetDir);
    const resolvedUpload = path.resolve(uploadDir);
    if (!resolvedTarget.startsWith(resolvedUpload)) {
      return NextResponse.json({ error: "Ungültiger Pfad" }, { status: 400 });
    }

    await mkdir(targetDir, { recursive: true });

    return NextResponse.json({
      success: true,
      folder: {
        id: safeFolderName,
        name: safeFolderName,
        filename: safeFolderName,
        path: currentPath
          ? `${currentPath}/${safeFolderName}`
          : safeFolderName,
        size: 0,
        type: "folder",
        isDirectory: true,
        url: null,
        uploadDate: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("Fehler beim Erstellen des Ordners:", error);
    return NextResponse.json(
      { error: "Fehler beim Erstellen des Ordners" },
      { status: 500 }
    );
  }
}

// Datei oder Ordner löschen
export async function DELETE(request: NextRequest) {
  try {
    const sessionCookie = request.cookies.get("auth-token");
    if (!sessionCookie) {
      return NextResponse.json(
        { error: "Nicht authentifiziert" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const filename = searchParams.get("filename");
    const isFolder = searchParams.get("isFolder") === "true";

    if (!filename) {
      return NextResponse.json(
        { error: "Kein Dateiname angegeben" },
        { status: 400 }
      );
    }

    const uploadDir = path.join(process.cwd(), "uploads");
    const filepath = path.join(uploadDir, filename);

    const resolvedTarget = path.resolve(filepath);
    const resolvedUpload = path.resolve(uploadDir);
    if (!resolvedTarget.startsWith(resolvedUpload)) {
      return NextResponse.json({ error: "Ungültiger Pfad" }, { status: 400 });
    }

    if (isFolder) {
      await deleteFolderRecursive(filepath);
    } else {
      await unlink(filepath);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Fehler beim Löschen:", error);
    return NextResponse.json(
      { error: "Fehler beim Löschen" },
      { status: 500 }
    );
  }
}
// Rekursive Hilfsfunktion zum Löschen eines Ordners und seines Inhalts
async function deleteFolderRecursive(folderPath: string) {
  const files = await readdir(folderPath);
  for (const file of files) {
    const filePath = path.join(folderPath, file);
    const stats = await stat(filePath);
    if (stats.isDirectory()) {
      await deleteFolderRecursive(filePath);
    } else {
      await unlink(filePath);
    }
  }
  await rmdir(folderPath);
}
// Hilfsfunktion zum Bestimmen des Dateityps basierend auf der Erweiterung für das Frontend
function getFileType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();

  const imageExts = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg"];
  const videoExts = [".mp4", ".webm", ".ogg", ".mov"];
  const audioExts = [".mp3", ".wav", ".ogg", ".m4a"];

  if (imageExts.includes(ext)) return "image/*";
  if (videoExts.includes(ext)) return "video/*";
  if (audioExts.includes(ext)) return "audio/*";
  if (ext === ".pdf") return "application/pdf";

  return "application/octet-stream";
}
