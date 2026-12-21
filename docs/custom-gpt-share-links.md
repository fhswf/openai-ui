# Eigene GPTs per Link teilen – API für `openai-proxy`

Status: Frontend in Arbeit in diesem Repo (Issue #298, Bereich „Weitergeben“).
Das Proxy-Backend `fhswf/openai-proxy` muss die unten beschriebenen Endpunkte
bereitstellen. Bis dahin zeigt die App beim Teilen einen Hinweis „noch nicht
verfügbar“.

Dieses Dokument richtet sich an die Entwicklung von `openai-proxy`. Es
beschreibt nur, was der Server tun muss. Ver- und Entschlüsselung passieren
ausschließlich im Browser.

## 1. Überblick

Nutzer können ein eigenes GPT (Name, System-Prompt, Modell, Tools, Skills …) per Link
an andere weitergeben. Das Verfahren entspricht den bestehenden Chat-Links
(siehe [zero-knowledge-chat.md](zero-knowledge-chat.md), Abschnitt 4.5 und 6.2):

1. Der Browser serialisiert das GPT im Austauschformat `kimpuls-custom-gpt`
   (dasselbe Format wie beim Datei-Export) und verschlüsselt es mit einem
   frisch erzeugten AES-256-GCM-Schlüssel `K_gpt`.
2. Der Browser lädt **nur das Chiffrat** hoch. Der Server vergibt ein
   Capability-Token mit Ablaufdatum.
3. Der Link enthält Token und `K_gpt` im **URL-Fragment**:
   `https://<app>/#gptShare=<token>&gptKey=<K_gpt als base64url>`.
   Browser senden das Fragment nicht an den Server, deshalb sieht der Server
   den Schlüssel nie.
4. Beim Öffnen schickt die App das Token im POST-Body, erhält das Chiffrat und
   entschlüsselt es lokal. Danach zeigt sie eine Vorschau, und der Nutzer kann
   das GPT übernehmen.

Wichtig für den Server:

- Er kann den Inhalt eines geteilten GPTs **nicht** lesen und muss es auch
  nicht. Er prüft nur Format, Größe, Ablauf und Berechtigung.
- Das GPT enthält keine Zugangsdaten. Tools werden nur über ihre Namen
  referenziert, MCP-Tokens bleiben beim Absender.

## 2. Endpunkte

Alle Endpunkte liegen unter `/api/zk`, wie die übrigen Zero-Knowledge-Routen.
Authentifizierung per Session-Cookie bzw. OIDC-Bearer-Token wie beim
bestehenden Proxy. Alle Endpunkte erwarten und liefern `application/json`.

Zero-Knowledge-Speicher (Passkey, Nutzerschlüssel) ist für GPT-Links **nicht**
nötig: Es genügt ein angemeldeter Nutzer.

### 2.1 Link erstellen

`POST /api/zk/gpt-shares` (angemeldet)

```json
{
  "ciphertext": "<base64url, AES-GCM-Chiffrat inkl. Tag>",
  "iv": "<base64url, 12 Byte>",
  "expiresInDays": 7
}
```

- `expiresInDays` ist einer der Werte `1`, `7` oder `30`. Andere Werte
  → `400 invalid_payload`.
- `ciphertext` höchstens 64 KiB (base64url-codiert), sonst
  `413 payload_too_large`.
- `iv` muss genau 12 Byte ergeben, sonst `400 invalid_payload`.

Antwort `201`:

```json
{ "token": "<zufälliges Token, mind. 32 Byte, base64url>", "expiresAt": "2026-12-11T10:00:00.000Z" }
```

Der Server speichert **nur den SHA-256-Hash** des Tokens, wie bei den Chat-Links.

### 2.2 Link widerrufen

`POST /api/zk/gpt-shares/revoke` (angemeldet, nur Ersteller)

```json
{ "token": "<token>" }
```

- `204` bei Erfolg, auch wenn der Link schon abgelaufen ist.
- `403 forbidden`, wenn der Aufrufer nicht der Ersteller ist.
- `404 not_found`, wenn das Token unbekannt ist.

### 2.3 Link einlösen

`POST /api/zk/public-shares/redeem-gpt` (angemeldet)

```json
{ "token": "<token>" }
```

Antwort `200`:

```json
{ "ciphertext": "<base64url>", "iv": "<base64url>", "expiresAt": "2026-12-11T10:00:00.000Z" }
```

- `404 not_found` für unbekannte, widerrufene **und** abgelaufene Tokens.
  Der Server unterscheidet die Fälle bewusst nicht, um keine Informationen
  über existierende Tokens preiszugeben.
- Ein Link kann beliebig oft eingelöst werden, bis er abläuft oder widerrufen
  wird (jeder Empfänger erhält eine eigene lokale Kopie).

## 3. Datenmodell

```
gpt_shares
  token_hash   bytes   PK (SHA-256 des Tokens)
  owner_id     string  (Ersteller)
  ciphertext   bytes
  iv           bytes
  created_at   ts
  expires_at   ts      (TTL-Index: Eintrag wird nach Ablauf gelöscht)
  revoked_at   ts?     (gesetzt beim Widerruf; danach wie nicht vorhanden)
```

Widerrufene Einträge dürfen auch sofort gelöscht werden. Es reicht, dass sie
danach mit `404` beantwortet werden.

## 4. Fehlerformat, Grenzen und Sicherheit

- Fehlerformat wie im übrigen `/api/zk`:
  `{ "error": { "code": "...", "message": "..." } }` mit `400 invalid_payload`,
  `401 unauthenticated`, `403 forbidden`, `404 not_found`,
  `413 payload_too_large`, `429 rate_limited`.
- Rate-Limit je Nutzer für das Erstellen (z. B. 30 Links pro Stunde) und für
  das Einlösen (z. B. 120 pro Stunde), um Raten von Tokens zu erschweren.
- Kein serverseitiges Logging von Request-Bodies oder Tokens.
- Tokens kryptographisch zufällig erzeugen (mind. 32 Byte) und nur als Hash
  speichern. Vergleiche in konstanter Zeit.
- Der Server muss das Chiffrat nicht verstehen. Er validiert nur Base64url,
  IV-Länge und Größe.

## 5. Frontend-Verhalten (zur Einordnung)

- Erstellen: Dialog am GPT im Editor mit Auswahl der Gültigkeit
  (1 / 7 / 30 Tage), Anzeige des Links mit Ablaufdatum, Widerrufen.
- Öffnen: Die App liest `gptShare`/`gptKey` aus dem Fragment, entfernt beides
  sofort aus der Adresszeile, löst ein, entschlüsselt und prüft den Inhalt mit
  derselben Validierung wie beim Datei-Import. Danach Vorschau mit
  „Zu meinen GPTs hinzufügen“. Das GPT erhält beim Empfänger eine neue ID.
- Skills des GPTs werden mit vollem Inhalt eingebettet. Das Limit von 64 KiB
  bleibt trotzdem bestehen: Die App berechnet die Größe vorher und bietet bei zu
  großen GPTs den Datei-Export an, statt den Endpunkt aufzurufen.
- Antwortet `POST /api/zk/gpt-shares` mit `404` (Endpunkt fehlt), zeigt die App
  „Teilen per Link ist noch nicht verfügbar“.
