import { NextResponse } from "next/server";
import iserv_transporter from "./transporter";

/**
 * API Route: E-Mail-Versand
 *
 * Verarbeitet eine POST-Anfrage zum Versand von E-Mails ueber den konfigurierten Mail-Transporter.
 * Erwartet im Request-Body: Empfaenger, Betreff, Nachricht und optional Dateianhänge.
 * Der HTML-Inhalt wird sowohl als HTML als auch als Textversion versendet.
 *
 * Bei erfolgreichem Versand wird eine JSON-Erfolgsmeldung zurueckgegeben.
 */
export async function POST(request: Request) {
  try {
    // JSON-Daten aus der Anfrage extrahieren
    const { to, subject, message, attachments } = await request.json();
    console.log("E-Mail-Daten empfangen:", { to, subject, message, attachments });

    // E-Mail senden
    const info = await iserv_transporter.sendMail({
      from: `"Cafeplaner" <${process.env.EMAIL}>`, // Absenderadresse aus der .env-Datei
      to: to, // Empfänger aus der Anfrage oder Standardwert
      bcc: process.env.EMAIL, // BCC an die eigene E-Mail-Adresse
      subject: subject || "Kein Betreff", // Betreff aus der Anfrage oder Standardwert
      text: message.replace(/<[^>]*>/g, ""), // HTML-Inhalt in reinen Text umwandeln
      html: message, // HTML-Inhalt der Nachricht
      attachments: attachments?.map((file: any) => ({
        filename: file.name,
        content: file.content, // Dateiinhalt (muss Base64 oder Buffer sein)
        contentType: file.type,
      })),
    });

    console.log("E-Mail gesendet: %s", info.messageId);

    // Erfolgsantwort zurückgeben
    return NextResponse.json({ success: true, message: "E-Mail wurde gesendet." });
  } catch (error) {
    console.error("Fehler beim Senden der E-Mail:", error);

    // Fehlerantwort zurückgeben
    return NextResponse.json({ success: false, message: "Fehler beim Senden der E-Mail." }, { status: 500 });
  }
}