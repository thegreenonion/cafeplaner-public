import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

export async function POST(request: NextRequest) {
  try {
    // Authentifizierung prüfen
    const sessionCookie = request.cookies.get("auth-token");
    if (!sessionCookie) {
      return NextResponse.json(
        { error: "Nicht authentifiziert" },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const files = formData.getAll("files") as File[];
    const currentPath = (formData.get("path") as string) || "";

    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: "Keine Dateien hochgeladen" },
        { status: 400 }
      );
    }

    // Upload-Verzeichnis AUSSERHALB von public erstellen
    const uploadDir = path.join(process.cwd(), "uploads");
    const targetDir = path.join(uploadDir, currentPath);

    // Pfad-Sicherheit
    const resolvedTarget = path.resolve(targetDir);
    const resolvedUpload = path.resolve(uploadDir);
    if (!resolvedTarget.startsWith(resolvedUpload)) {
      return NextResponse.json({ error: "Ungültiger Pfad" }, { status: 400 });
    }

    await mkdir(targetDir, { recursive: true });

    const uploadedFiles = [];

    for (const file of files) {
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      // Eindeutigen Dateinamen generieren
      const timestamp = Date.now();
      const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_"); // regex ;) für erlaubte Zeichen (!@# sind verboten)
      const filename = `${timestamp}_${safeName}`;
      const filepath = path.join(targetDir, filename);

      // Datei speichern
      await writeFile(filepath, buffer);

      const relativePath = currentPath
        ? `${currentPath}/${filename}`
        : filename;

      uploadedFiles.push({
        id: timestamp.toString(),
        name: file.name,
        filename: filename,
        path: relativePath,
        size: file.size,
        type: file.type,
        isDirectory: false,
        url: `/api/download?file=${encodeURIComponent(relativePath)}`,
        uploadDate: new Date().toISOString(),
      });
    }

    return NextResponse.json({
      success: true,
      files: uploadedFiles,
    });
  } catch (error) {
    console.error("Upload-Fehler:", error);
    return NextResponse.json(
      { error: "Fehler beim Hochladen der Dateien" },
      { status: 500 }
    );
  }
}
