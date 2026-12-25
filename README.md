# Cafeplaner

Schichtplanung, Kontakte, Einkaufsliste, Dateien und E-Mail-Versand mit Next.js und MySQL. Feiertage und Ferien sind auf Berlin eingestellt.

## Lokal starten

Du brauchst Git, Node.js 22 oder neuer und Docker mit Compose v2 (Linux-Container). Der erste Build benötigt Internetzugang.

```sh
git clone https://github.com/thegreenonion/cafeplaner-public.git
cd cafeplaner-public
node setup.mjs
docker compose up -d --build
docker compose exec app node admin.mjs admin admin@example.org
```

Ersetze die Beispieladresse vor dem letzten Befehl durch deine eigene. Das Skript legt den ersten Administrator an und gibt einmal ein zufälliges Passwort aus. Melde dich auf [localhost:3000](http://localhost:3000) mit dem Benutzernamen `admin` an und ändere das Passwort im Profil. Weitere Konten legst du im Menü an.

## Betrieb

- `node setup.mjs` erzeugt einmalig eine lokale `.env` aus der Vorlage. Bewahre sie sicher auf. Der Pepper wird für bestehende Passwörter benötigt.
- MySQL erstellt die Tabellen aus `init.sql` beim ersten Start mit leerem Volume. Es gibt keine vorinstallierten Konten. Datenbank und Uploads bleiben in den Docker-Volumes `database` und `uploads` erhalten. Sichere beide zusammen mit der Konfiguration.
- Mit `docker compose down` stoppst du die Dienste. Mit `docker compose up -d` startest du sie erneut. Die Option `down -v` löscht auch die Daten.
- Bei Startproblemen helfen `docker compose ps` und `docker compose logs app mysql`. Port 3000 muss frei sein.
- Der Webserver ist nur lokal erreichbar. Für Netzwerkbetrieb einen HTTPS-Reverse-Proxy einrichten und `WEBSITE_URL` anpassen.

## Optionaler Mailversand

Trage in der lokalen `.env` den Absender `EMAIL`, die öffentliche `WEBSITE_URL` und die SMTP-Einstellungen deines Anbieters ein. Für STARTTLS auf Port 587 ist `SMTP_SECURE=false` üblich, für direktes TLS auf 465 `true`. Der Absender erhält eine Blindkopie.

Übernimm Änderungen mit `docker compose up -d`. Für tägliche Erinnerungen um 06:00 Uhr (Europe/Berlin) verwende stattdessen `docker compose --profile mail up -d --build`. Zum Stoppen inklusive Cron nutze `docker compose --profile mail down`.
