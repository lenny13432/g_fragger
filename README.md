# G_Fragger – Website + Team-Panel

Website für den Twitch-Streamer **G_Fragger** mit eingebautem **Team-Panel**.
Läuft als **Cloudflare Worker**, die Daten liegen in **Cloudflare D1** (genau wie bei RLS).

## Aufbau
| Ordner / Datei | Inhalt |
|---|---|
| `public/index.html` | Die Website (Startseite) |
| `public/admin/` | Team-Panel (`/admin/`) |
| `public/impressum.html`, `public/datenschutz.html` | Vorlagen – **bitte ausfüllen** |
| `public/img/` | Logo, Banner, Bilder |
| `src/worker.js` | Schnittstelle zur Datenbank (Login, Team, Beiträge, Website-Einstellungen) |
| `wrangler.toml` | Einstellungen für Cloudflare (Name, Datenbank) |
| `schema.sql` | Aufbau der Datenbank-Tabellen (optional – der Worker legt sie selbst an) |

## Einrichtung in Cloudflare (einmalig)

**1. Datenbank**
Die Datenbank `gfragger` ist schon in `wrangler.toml` eingetragen (ID `dc48d9ab-…`). Nur bei einer neuen Datenbank die ID dort ersetzen.

**2. Worker mit GitHub verbinden**
Alles in ein GitHub-Repository hochladen → Cloudflare → **Workers & Pages** → **Erstellen** → **Repository importieren** → dieses Repository wählen.
- Build-Befehl: **leer**
- Bereitstellungsbefehl: `npx wrangler deploy` (Standard)

**3. Einrichtungsschlüssel**
Im Worker → **Einstellungen** → **Variablen und Geheimnisse** → **Hinzufügen** → Typ **Geheimnis**
- `SETUP_KEY` = ein selbst ausgedachtes Wort

**4. Owner-Konto anlegen**
`https://DEINE-SEITE/admin/` öffnen → Einrichtungsschlüssel, Benutzername und Passwort eingeben → fertig.
Danach unter **Team & Rechte** weitere Mitglieder (z. B. Lenny) mit Start-Passwort anlegen.

**5. Eigene Domain (optional)**
Worker → **Einstellungen** → **Domains & Routen** → **Hinzufügen** → eigene Domain eintragen.

## Neu: Erweiterungen
- **Clip-Queue**: Zeitstempel aus dem Stream (mit VOD-Link, springt direkt an die Stelle) → Offen / Im Schnitt / Fertig → mit einem Klick Beitrag daraus machen
- **Kommentare** im Beitrag-Editor (Feedback statt WhatsApp)
- **Stream-Log & Twitch**: Streams mit Dauer, Peak, Ø, neuen Followern; Spiele-Vergleich; VODs von Twitch mit einem Klick übernehmen
- **Ranked-Tracker** für R6 und FC 27 – aktueller Rang erscheint auf der Website bei den Games
- **News** → erscheinen auf der Website im News-Bereich
- **Giveaways** → Zuschauer tragen sich auf der Website mit Twitch-Namen ein, Gewinner per Zufall
- **Anfragen** aus dem Kontaktformular der Website (mit Spam-Schutz)
- **Sponsoren & Deals** als Board
- **Dateien**: Thumbnails, Overlays usw. hochladen (bis 20 MB pro Datei, gespeichert in D1 – nichts extra einzurichten)
- **Wochenbericht** im Panel + automatisch jeden Montag 8 Uhr in Discord
- **Integrationen**: Discord-Webhook (Benachrichtigungen pro Ereignis an/aus) und Twitch (Live-Status, Follower, VODs)
- **2-Faktor-Login** mit Authenticator-App (Profil & Passwort → Einrichten)

### Discord verbinden
Discord → Kanal-Einstellungen → **Integrationen** → **Webhooks** → **Neuer Webhook** → **Webhook-URL kopieren** → im Panel unter **Integrationen** einfügen → **Speichern** → **Test senden**.

### Twitch verbinden
1. https://dev.twitch.tv/console/apps öffnen (Twitch-Konto mit aktivierter 2FA)
2. **Register Your Application**: Name z. B. „G_Fragger Website“, OAuth Redirect URL `http://localhost`, Kategorie **Website Integration**, Client-Typ **Confidential**
3. **Manage** → Client-ID kopieren → **New Secret** → Secret kopieren
4. Im Panel unter **Integrationen** eintragen → **Speichern & prüfen**

Danach zeigt die Website den echten Live-Status (statt „laut Plan“).

## Team-Panel
- **Dashboard**: Begrüßung, Zahlen der Woche, Countdown zum nächsten Stream, Wochenagenda, eigene Aufgaben, Pinnwand, Top-Ideen, Aktivität
- **Redaktionsplan**: Kanban (Idee → In Arbeit → Freigabe → Geplant → Veröffentlicht) mit Drag & Drop, oder Listenansicht mit Sortierung; Filter nach Plattform, Person, Kampagne
- **Beitrag-Editor**: Plattform, Format, Datum, Kampagne, Zuständig, Caption mit Zeichenzähler je Plattform, Vorlagen einfügen, 5-Punkte-Checkliste
- **Content-Kalender**: Monatsansicht, Beiträge per Drag & Drop verschieben, Streamtage markiert
- **Kampagnen** mit Fortschritt, **Ideen-Pool** mit Abstimmung, **Kennzahlen** mit Verlaufsdiagramm, **Hashtags & Vorlagen**
- **Website** (Owner/Admin): Streamplan, Social-Links, Team-Seite, Über-mich-Text, Ankündigungsleiste – sofort online
- **Team & Rechte** (Owner): Mitglieder anlegen, Rollen, deaktivieren, Passwort zurücksetzen
- **Aktivität**: wer hat wann was geändert
- Tastenkürzel: **Strg + K** Suche/Befehle · **N** neuer Beitrag · **Strg + Enter** speichern · **Esc** schließen

### Rollen
| Rolle | Darf |
|---|---|
| Owner | alles, inkl. Team verwalten |
| Admin | Content + Website bearbeiten |
| Mitglied | Content planen (Redaktionsplan, Kalender, Kampagnen, Ideen, Kennzahlen, Vorlagen) |

## Sicherheit
- Passwörter mit PBKDF2 (100.000 Runden) gespeichert, nie im Klartext
- Login-Sitzung als HttpOnly-Cookie (7 Tage), Schutz gegen fremde Seiten (SameSite + eigener Header)
- Nach 8 falschen Logins in 15 Minuten wird die IP kurz gesperrt
- Der Twitch-Player wird erst nach Klick geladen (Datenschutz)

## Lokal testen (optional)
```
npm i -g wrangler
cp .dev.vars.example .dev.vars
wrangler dev
```
Dann `http://localhost:8787` und `http://localhost:8787/admin/` öffnen.

## Änderungen
Datei auf GitHub bearbeiten oder neu hochladen → **Commit changes** → nach 1–2 Minuten ist alles online.
Die Datenbank bleibt dabei unverändert.

## OBS-Fernsteuerung

Das Team (Owner/Admins) kann G_Fraggers OBS über **Stream → OBS-Steuerung** fernsteuern.
So funktioniert es: In OBS läuft ein Browser-Dock (`/admin/obs`). Es verbindet sich lokal mit OBS
(obs-websocket, Port 4455) und über den Worker (Durable Object `ObsRelay`) mit dem Panel.

**Empfohlen – fester Link:** Im Panel unter OBS-Steuerung „Link erzeugen“ und den Link als Browser-Quelle (10×10) in OBS einfügen. Die Verbindung startet dann automatisch mit OBS, ohne Dock und Login. Sperren/Erneuern und Pausieren geht im Panel.

Alternativ über das Dock, einmalig bei G_Fragger:
1. OBS → Werkzeuge → WebSocket-Servereinstellungen: Server aktivieren, Authentifizierung an, Passwort setzen.
2. OBS → Docks → Benutzerdefinierte Browser-Docks: URL `https://<deine-domain>/admin/obs` hinzufügen.
3. Im Dock mit dem Panel-Login anmelden, WebSocket-Passwort eintragen, Verbinden.

Das OBS-Passwort bleibt auf G_Fraggers PC. Nur freigegebene Befehle (Szenen, Quellen, Audio, Stream,
Aufnahme, Replay, Studio-Modus, Vorschau) werden ausgeführt – kein Zugriff auf Stream-Key oder Einstellungen.
