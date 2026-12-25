import { NextResponse } from 'next/server';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
// pdf-lib importieren für PDF-Erstellung

// Schnittstelle für Einkaufslisten-Artikel
interface ShoppingItem {
  id: number;
  name: string;
  icon: string;
  defaultAmount: string;
  amount: number;
}
// POST-Handler zum Erstellen und Exportieren der Einkaufsliste als PDF
export async function POST(request: Request) {
  try {
    const body = await request.json();
    console.log('Received request body:', body);
    
    const { items }: { items: ShoppingItem[] } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      console.error('Invalid items:', items);
      return NextResponse.json(
        { error: 'Keine gültigen Artikel vorhanden' },
        { status: 400 }
      );
    }

    console.log('Creating PDF for', items.length, 'items');

    // PDF erstellen
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595, 842]); // A4 Format
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const { width, height } = page.getSize();
    let yPosition = height - 50;

    // Titel zeichnen
    page.drawText('Einkaufsliste', {
      x: 50,
      y: yPosition,
      size: 24,
      font: fontBold,
      color: rgb(0.2, 0.4, 0.8),
    });

    yPosition -= 10;
    page.drawRectangle({
      x: 50,
      y: yPosition - 5,
      width: width - 100,
      height: 2,
      color: rgb(0.2, 0.4, 0.8),
    });

    yPosition -= 30;

    // Datum
    const today = new Date().toLocaleDateString('de-DE', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    page.drawText(`Erstellt am: ${today}`, {
      x: 50,
      y: yPosition,
      size: 10,
      font: font,
      color: rgb(0.4, 0.4, 0.4),
    });

    yPosition -= 30;

    // Zusammenfassung
    page.drawText(`Anzahl Artikel: ${items.length}`, {
      x: 50,
      y: yPosition,
      size: 12,
      font: fontBold,
      color: rgb(0.2, 0.2, 0.2),
    });

    const totalAmount = items.reduce((sum, item) => sum + item.amount, 0);
    page.drawText(`Gesamtmenge: ${totalAmount}`, {
      x: 250,
      y: yPosition,
      size: 12,
      font: fontBold,
      color: rgb(0.2, 0.2, 0.2),
    });

    yPosition -= 30;

    // Tabellenüberschriften
    page.drawRectangle({
      x: 40,
      y: yPosition - 20,
      width: width - 80,
      height: 25,
      color: rgb(0.9, 0.9, 0.9),
    });

    page.drawText('Artikel', {
      x: 50,
      y: yPosition - 15,
      size: 12,
      font: fontBold,
    });

    page.drawText('Menge', {
      x: 350,
      y: yPosition - 15,
      size: 12,
      font: fontBold,
    });

    page.drawText('Details', {
      x: 440,
      y: yPosition - 15,
      size: 12,
      font: fontBold,
    });

    yPosition -= 35;

    // Artikel auflisten
    let currentPage = page;
    items.forEach((item, index) => {
      // Prüfen ob neue Seite nötig
      if (yPosition < 80) {
        currentPage = pdfDoc.addPage([595, 842]);
        yPosition = height - 50;
      }

      // Alternierenden Hintergrund
      if (index % 2 === 0) {
        currentPage.drawRectangle({
          x: 40,
          y: yPosition - 18,
          width: width - 80,
          height: 25,
          color: rgb(0.98, 0.98, 0.98),
        });
      }

      // Artikelname zeichnen
      currentPage.drawText(item.name, {
        x: 50,
        y: yPosition - 12,
        size: 11,
        font: font,
      });

      // Menge
      currentPage.drawText(`${item.amount}x`, {
        x: 350,
        y: yPosition - 12,
        size: 11,
        font: fontBold,
        color: rgb(0, 0.5, 0),
      });

      // Details
      if (item.defaultAmount) {
        currentPage.drawText(item.defaultAmount, {
          x: 440,
          y: yPosition - 12,
          size: 9,
          font: font,
          color: rgb(0.4, 0.4, 0.4),
        });
      }

      yPosition -= 28;
    });

    // Fußzeile
    page.drawText('Erstellt mit der cafetaria-App', {
      x: 50,
      y: 30,
      size: 8,
      font: font,
      color: rgb(0.6, 0.6, 0.6),
    });

    // PDF als Bytes serialisieren
    const pdfBytes = await pdfDoc.save();
    console.log('PDF created successfully, size:', pdfBytes.length);

    // Response mit PDF
    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Einkaufsliste_${new Date().toLocaleDateString('de-DE').replace(/\./g, '-')}.pdf"`,
      },
    });
  } catch (error) {
    console.error('Fehler beim PDF-Export:', error);
    console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    return NextResponse.json(
      { error: 'Fehler beim Erstellen der PDF', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}