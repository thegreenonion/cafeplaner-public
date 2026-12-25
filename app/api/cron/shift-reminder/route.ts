import { NextRequest, NextResponse } from "next/server";
import pool from "@/app/lib/db";
import iserv_transporter from "../../send-emails/transporter";

/**
 * API Route: /api/cron/shift-reminder
 *
 * Crontab: 
 * 
 * Aufgabe:
 * - Versendet automatische Erinnerungs-E-Mails für Schichten, die morgen stattfinden
 * - Zielgruppe: Nutzer ohne Pause, die noch nicht in der jeweiligen Schicht eingetragen sind
 *
 * Nutzen:
 * - Erhöht die Chance, dass offene Schichtplätze rechtzeitig besetzt werden
 * - Reduziert manuelles Nachfragen durch Admins
 * - Verhindert doppelte Erinnerungen über das Feld `reminder_24h_sent_at`
 *
 * Trigger / Ausführung:
 * - Route ist für einen Cron-Trigger gedacht (z. B. täglich um 06:00 Europe/Berlin)
 * - Kann auch manuell per POST getestet werden
 * - Optionaler Bearer-Token-Schutz über `CRON_SECRET`
 *
 * Workflow:
 * 0) SETUP: Schedueler mit `crontab.sh` einrichten (normalerweise eingerichtet vom Dockerfile), SMTP-Transporter konfigurieren, Umgebungsvariablen setzen
 * 1) Token prüfen (falls `CRON_SECRET` gesetzt ist)
 * 2) Ziel-Datum "morgen" in Berlin-Zeit berechnen
 * 3) Prüfen, ob die Spalte `reminder_24h_sent_at` existiert; bei Bedarf anlegen
 * 4) Relevante Schichten für morgen laden, die noch nicht erinnert wurden
 * 5) Verfügbare Empfänger (pauseStatus = 0) laden und bereits eingetragene User ausschließen
 * 6) Reminder-Mail (Text + HTML) mit aktuellem Besetzungsstatus versenden
 * 7) Schicht als erinnert markieren (`reminder_24h_sent_at = NOW()`)
 *
 * Voraussetzungen:
 * - Korrekte DB-Verbindung (MySQL)
 * - SMTP-Konfiguration in Umgebungsvariablen
 * - `EMAIL` als Absenderadresse gesetzt
 * - Optional `WEBSITE_URL` für den Mail-Link zum Cafeplaner
 *
 * Antwort:
 * - JSON mit `success`, `targetShiftDate`, `sentReminders` (Summe der versendeten in den zwei Schichten) oder Fehlermeldung
 */

// Zerlegt ein Datum in Berlin-Zeit in einzelne Bestandteile (Jahr/Monat/Tag/Stunde).
function getBerlinDateParts(date: Date) {
	const parts = new Intl.DateTimeFormat("en-CA", {
		timeZone: "Europe/Berlin",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
		hourCycle: "h23",
	}).formatToParts(date);

	const map: Record<string, string> = {};
	for (const part of parts) {
		if (part.type !== "literal") {
			map[part.type] = part.value;
		}
	}

	return {
		year: Number(map.year),
		month: Number(map.month),
		day: Number(map.day),
		hour: Number(map.hour),
	};
}

// Liefert ein YYYY-MM-DD Datum mit Tages-Offset relativ zum aktuellen Berliner Datum.
function getDateKeyWithOffsetInBerlin(now: Date, offsetDays: number): string {
	const berlin = getBerlinDateParts(now);
	const shiftedUtc = new Date(Date.UTC(berlin.year, berlin.month - 1, berlin.day + offsetDays));
	const year = shiftedUtc.getUTCFullYear();
	const month = String(shiftedUtc.getUTCMonth() + 1).padStart(2, "0");
	const day = String(shiftedUtc.getUTCDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
}

// Normalisiert SQL-Datumswerte auf YYYY-MM-DD, egal ob sie als String oder Date kommen.
function normalizeSqlDate(value: Date | string): string {
	if (typeof value === "string") {
		return value.slice(0, 10);
	}

	const year = value.getUTCFullYear();
	const month = String(value.getUTCMonth() + 1).padStart(2, "0");
	const day = String(value.getUTCDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
}

// Formatiert ein Datum fuer die Mailausgabe als DD.MM.YYYY.
function formatDateGerman(dateKey: string): string {
	const [year, month, day] = dateKey.split("-");
	return `${day}.${month}.${year}`;
}

async function handleCron(request: NextRequest) {
	// Optionaler Schutz: Route darf nur mit gueltigem Bearer-Token laufen.
	const expectedSecret = process.env.CRON_SECRET;
	if (expectedSecret) {
		const authHeader = request.headers.get("authorization") || "";
		const providedToken = authHeader.startsWith("Bearer ")
			? authHeader.slice("Bearer ".length)
			: "";

		if (!providedToken || providedToken !== expectedSecret) {
			return NextResponse.json(
				{ success: false, message: "Unauthorized" },
				{ status: 401 }
			);
		}
	}

	// Referenzzeitpunkt fuer die Berechnung "morgen" in Berliner Zeitzone.
	const now = new Date();
	const berlinNow = getBerlinDateParts(now);

	// Mailversand nur in der Stunde 06:00-06:59 Europe/Berlin.
	if (berlinNow.hour !== 6) {
		return NextResponse.json({
			success: true,
			skipped: true,
			message: "Cron außerhalb des 6-Uhr-Zeitfensters (Europe/Berlin).",
		});
	}

	const targetShiftDate = getDateKeyWithOffsetInBerlin(now, 1);
	const connection = await pool.getConnection();

	try {
		// Spalte 'reminder_24h_sent_at' anlegen, falls sie noch nicht existiert.
		// 'reminder_24h_sent_at' dient für das Vermeiden von Dopplungen
		const [existingReminderColumn] = await connection.query(
			`SHOW COLUMNS FROM shift LIKE 'reminder_24h_sent_at'`
		);

		if ((existingReminderColumn as any[]).length === 0) {
			await connection.query(
				`ALTER TABLE shift ADD COLUMN reminder_24h_sent_at DATETIME NULL` // Hinzufügen der Spalte
			);
		}

		// Schichten fuer morgen laden:
		// Reminder nur senden, wenn noch nicht komplett besetzt (hier: 0 oder nur firstID belegt).
		const [shiftRows] = await connection.query(
			`
			SELECT
				s.id,
				s.date,
				DATE_FORMAT(s.date, '%Y-%m-%d') AS dateKey,
				s.late,
				s.firstID,
				s.secondID,
				s.thirdID
			FROM shift s
			WHERE DATE(s.date) = ?
				AND s.reminder_24h_sent_at IS NULL
				AND (
					(s.firstID IS NULL AND s.secondID IS NULL AND s.thirdID IS NULL)
					OR
					(s.firstID IS NOT NULL AND s.secondID IS NULL AND s.thirdID IS NULL)
				)
			`,
			[targetShiftDate]
		);

		const shifts = shiftRows as any[];
		let sentCount = 0;

		for (const shift of shifts) {
			// Alle verfuegbaren Nutzer ohne Pause laden.
			const [allUsersRows] = await connection.query(
				`
				SELECT
					id,
					email,
					COALESCE(
						NULLIF(TRIM(CONCAT_WS(' ', firstname, lastname)), ''),
						name
					) AS name
				FROM user
				WHERE pauseStatus = 0
				`
			);

			const allUsers = allUsersRows as Array<{ id: number; email: string; name: string }>;

			// Bereits eingetragene IDs der Schicht sammeln und aus der Empfaengerliste entfernen.
			const enrolledIds = new Set([shift.firstID, shift.secondID, shift.thirdID].filter((id) => id !== null));
			const unassignedUsers = allUsers.filter((user) => !enrolledIds.has(user.id));

			// Wenn niemand mehr informiert werden muss, nächste Schicht.
			if (unassignedUsers.length === 0) {
				continue;
			}

			const recipients = unassignedUsers.map((user) => user.email);
			const usersById = new Map(allUsers.map((user) => [user.id, user.name]));

			// Namen der bereits eingetragenen Personen ermitteln (oder "Nicht besetzt" falls ID da aber kein Nutzer mehr).
			const firstSlotName =
				shift.firstID !== null ? usersById.get(shift.firstID) || "Nicht besetzt" : "Nicht besetzt";
			const secondSlotName =
				shift.secondID !== null ? usersById.get(shift.secondID) || "Nicht besetzt" : "Nicht besetzt";
			const thirdSlotName =
				shift.thirdID !== null ? usersById.get(shift.thirdID) || "Nicht besetzt" : "Nicht besetzt";

			const missingCount = 3 - enrolledIds.size; // Anzahl der fehlenden Personen (3 Slots insgesamt)

			// Schichttyp und Datumsformat für die Mail bestimmen.
			const shiftType = shift.late ? "Spätschicht" : "Frühschicht";
			const firstSlotLabel = shift.late ? "Slot 1" : "Einkauf";
			
			const shiftDateKey = typeof shift.dateKey === "string"
				? shift.dateKey
				: targetShiftDate;
			const shiftDateGerman = formatDateGerman(shiftDateKey);
			
			// Website URL aus ENV
			const websiteUrl = process.env.WEBSITE_URL;

			// Reminder-Mail fuer diese Schicht versenden.
			await iserv_transporter.sendMail({
				from: `"Cafeplaner" <${process.env.EMAIL}>`,
				to: recipients,
				bcc: process.env.EMAIL,
				subject: `Erinnerung: ${shiftType} am ${shiftDateGerman}`,
				text:
					`Erinnerung: Morgen (${shiftDateGerman}) findet in der Cafeteria die ${shiftType} statt.\n` +
					`Es fehlen noch ${missingCount} Person(en).\n\n` +
					`Aktueller Stand:\n` +
					`1. ${firstSlotLabel}: ${firstSlotName}\n` +
					`2. Slot 2: ${secondSlotName}\n` +
					`3. Slot 3: ${thirdSlotName}\n\n` +
					`Falls du dich eintragen willst, besuche den Cafeplaner: ${websiteUrl}`,
				html:
					`<p><strong>Erinnerung:</strong> Morgen (${shiftDateGerman}) findet in der Cafeteria die <strong>${shiftType}</strong> statt.</p>` +
					`<p>Es fehlen noch <strong>${missingCount}</strong> Person(en).</p>` +
					`<p><strong>Aktueller Stand:</strong></p>` +
					`<ol>` +
					`<li>${firstSlotLabel}: ${firstSlotName}</li>` +
					`<li>Slot 2: ${secondSlotName}</li>` +
					`<li>Slot 3: ${thirdSlotName}</li>` +
					`</ol>` +
					`<p>Falls du dich eintragen willst, besuche den <a href="${websiteUrl}" target="_blank" rel="noopener noreferrer">Cafeplaner</a>.</p>`,
			});

			// Markierung setzen, damit die gleiche Schicht nicht mehrfach erinnert wird.
			await connection.query(
				`UPDATE shift SET reminder_24h_sent_at = NOW() WHERE id = ?`,
				[shift.id]
			);

			sentCount += recipients.length;
		}

		// Debug/Monitoring-Response fuer manuellen Cron-Test.
		return NextResponse.json({
			success: true,
			targetShiftDate,
			sentReminders: sentCount,
		});
	} catch (error) {
		console.error("Fehler beim Cron-Reminder:", error);
		return NextResponse.json(
			{ success: false, message: "Fehler beim automatischen E-Mail-Versand" },
			{ status: 500 }
		);
	} finally {
		connection.release();
	}
}

export async function POST(request: NextRequest) {
	return handleCron(request);
}