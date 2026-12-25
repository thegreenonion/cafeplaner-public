import { NextRequest, NextResponse } from "next/server";
import { readFile, stat } from "fs/promises";
import path from "path";
// import von NextRequest und NextResponse für API-Route
// 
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

    const { searchParams } = new URL(request.url);
    const filePath = searchParams.get("file");

    if (!filePath) {
      return NextResponse.json(
        { error: "Kein Dateiname angegeben" },
        { status: 400 }
      );
    }

    const uploadDir = path.join(process.cwd(), "uploads");
    const filepath = path.join(uploadDir, filePath);

    // Sicherheit: Verhindere Directory Traversal Angriffe
    const resolvedPath = path.resolve(filepath);
    const resolvedUpload = path.resolve(uploadDir);
    if (!resolvedPath.startsWith(resolvedUpload)) {
      return NextResponse.json({ error: "Ungültiger Pfad" }, { status: 400 });
    }

    try {
      // Prüfe ob Datei existiert
      await stat(filepath);

      // Datei lesen
      const fileBuffer = await readFile(filepath);

      // Bestimme Content-Type
      const filename = path.basename(filePath);
      const contentType = getContentType(filename);

      // Extrahiere Original-Dateinamen (nach dem Timestamp)
      const parts = filename.split("_");
      const originalName = parts.slice(1).join("_") || filename;

      return new NextResponse(fileBuffer, {
        headers: {
          "Content-Type": contentType,
          "Content-Disposition": `attachment; filename="${originalName}"`,
        },
      });
    } catch {
      return NextResponse.json(
        { error: "Datei nicht gefunden" },
        { status: 404 }
      );
    }
  } catch (error) {
    console.error("Download-Fehler:", error);
    return NextResponse.json(
      { error: "Fehler beim Herunterladen der Datei" },
      { status: 500 }
    );
  }
}
// Hilfsfunktion zur Bestimmung des Content-Types basierend auf Dateiendung
function getContentType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();

  const types: { [key: string]: string } = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".pdf": "application/pdf",
    ".doc": "application/msword",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".xls": "application/vnd.ms-excel",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".zip": "application/zip",
    ".mp4": "video/mp4",
    ".mp3": "audio/mpeg",
    ".txt": "text/plain",
  };

  return types[ext] || "application/octet-stream";
}
