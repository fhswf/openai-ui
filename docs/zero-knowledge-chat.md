# Zero-Knowledge, geräteübergreifende Chats

Status: Frontend-Opt-in, Schlüsselverwaltung, verschlüsselte Synchronisierung von
Chats und Einstellungen sowie Chat-Freigaben sind in diesem Repo implementiert. Das Proxy-Backend `fhswf/openai-proxy` muss die
unten beschriebene `/api/zk`-API bereitstellen, einschließlich Prüfung von
WebAuthn-Assertions und getrennter Speicherung der beiden Public Keys.

Dieses Dokument beschreibt, wie Chatverläufe so gespeichert werden, dass der
Server sie **niemals** im Klartext sieht (Zero Knowledge), geräteübergreifend
verfügbar sind und mit anderen Nutzern geteilt werden können.

## 1. Ziele und Nicht-Ziele

Ziele

- Chats und Einstellungen geräteübergreifend speichern und laden.
- Vertraulichkeit gegen den Server und gegen Netzwerk-Angreifer. Der
  Server speichert ausschließlich Chiffrat und Schlüssel-Hüllen.
- Teilen eines Chats mit anderen Nutzern, ohne das gesamte Chiffrat neu zu
  verschlüsseln.
- Kein Klartext-Private-Key verlässt jemals das Gerät.
- Einstellungen einschließlich API-Zugangsdaten werden mit einem eigenen
  zufälligen Schlüssel verschlüsselt und sind nur auf entsperrten Geräten lesbar.
- Wiederherstellung des eigenen Schlüssels auf einem neuen Gerät über den
  Passkey (WebAuthn PRF).
- **Opt-in:** Die zentrale Speicherung ist standardmäßig aus. Schlüsselpaar,
Passkey und Upload passieren erst, wenn der Nutzer dies im Benutzer-Menü
aktiv explizit einschaltet. Bei der Registrierung benennt der Nutzer den
Passkey oder das Gerät. Zusätzliche Passkeys können später im selben Menü
hinzugefügt werden. Ohne Opt-in bleibt alles wie bisher lokal.

Nicht-Ziele (bewusste Grenzen)

- Kein Schutz gegen einen kompromittierten Client oder bösartige
  Browsererweiterungen.
- Keine Ende-zu-Ende-Vertraulichkeit gegenüber dem LLM-Anbieter (OpenAI bzw.
  Proxy): Nachrichten werden zum Modell gesendet, dort also im Klartext
  verarbeitet. Zero Knowledge bezieht sich ausschließlich auf die
  **Persistenz**.
- Kein server-seitiges Suchen/Indexieren über den Klartext.

## 2. Bedrohungsmodell

| Angreifer | Kann lesen? | Begründung |
| --- | --- | --- |
| Server-/DB-Betreiber | nein | sieht nur AES-GCM-Chiffrat und verschlüsselte Schlüssel-Hüllen, auch für Einstellungen |
| Netzwerk (TLS-terminierender Proxy) | nein | Klartext existiert nur im Browser |
| Anderer Nutzer ohne Freigabe | nein | besitzt keine Hülle für `K_chat` |
| Nutzer mit Freigabe | ja | besitzt `Enc(PK_empf, K_chat)` |
| Malware/Browser-Extension auf dem Gerät | ja | liegt außerhalb des Modells |

Annahmen: OIDC-Identität ist authentisch; die `credentialId` wird serverseitig
auf die authentifizierte Identität abgebildet; WebAuthn-Assertions werden
serverseitig verifiziert (Passkey ist der Zugang zu `encryptedSK`, nicht der
Sitzungs-Login des OIDC).

## 3. Schlüssel-Hierarchie

```
Passkey (Hardware)  --WebAuthn PRF(salt)-->  IKM (32 Byte)
IKM                 --HKDF-SHA256--------->  K_pass  (AES-GCM-256, KEK)
K_pass              --AES-GCM-------------->  (K_pass schützt SK)
Nutzer-Schlüsselpaar:  PK_user / SK_user     (ECDH P-256; bestehende RSA-OAEP-Schlüssel bleiben unterstützt)
                        PK_user  -> Klartext auf Server
                        SK_user  -> mit K_pass verschlüsselt auf Server
Pro Chat:            K_chat                  (AES-GCM-256, zufällig)
                        Chiffrat der Nachrichten mit K_chat
                        Key-Header: ECDH + HKDF + AES-GCM je Empfänger
```

- `K_pass` ist die Key-Encryption-Key. Sie wird bei jeder Sitzung neu aus dem
  Passkey abgeleitet und nie persistiert.
- `SK_user` (der eigentliche Content-Key) wird mit `K_pass` verpackt
  (`encryptedSK`) und hochgeladen, damit ein neues Gerät ihn wiederherstellen
  kann.
- `K_chat` wird pro Chat zufällig erzeugt. Der Chatverlauf wird damit
  symmetrisch verschlüsselt. Zum Teilen wird nur `K_chat` für jeden Empfänger
  asymmetrisch verpackt (Hybride Verschlüsselung / Multi-Recipient).

## 4. Client-Flow (Frontend, dieses Repo)

### 4.0 Aktivierung: wann entstehen die Schlüssel?

Es gibt **keine** automatische Schlüsselerzeugung. Ohne ausdrückliches Opt-in
passiert gar nichts: kein Passkey, kein Schlüsselpaar, kein Upload. Der Nutzer
aktiviert die Funktion selbst im Benutzer-Menü (Option `general.zkStorage`,
Toggle „Verschlüsselte geräteübergreifende Speicherung“). Erst beim Umlegen
dieses Schalters läuft der Registrierungs-Flow (4.1). Das vermeidet einen
unerwarteten Biometrie-Dialog beim Login und hält das Default-Verhalten
unverändert lokal.

Die WebAuthn-RP-ID ist standardmäßig der Hostname der App. Sie muss bei
Registrierung, Assertion und Backend-Prüfung übereinstimmen. Ein Browserwechsel
auf demselben Hostnamen ist in Ordnung; `localhost`, `127.0.0.1` und ein
Produktionshostname sind unterschiedliche RP-IDs.

Das Backend führt Passkeys pro RP-ID und liefert einer Website nur die
Passkeys, die für deren Hostname gültig sind. Ein gemeinsamer Vault kann auf
mehreren Websites trotzdem denselben privaten Benutzerschlüssel verwenden:
Auf der zweiten Website erzeugt der Browser einen einmaligen ECDH-Anfragecode.
Auf der ersten Website bestätigt der Nutzer einen vorhandenen Passkey und
erzeugt damit einen verschlüsselten Antwortcode. Beide Codes werden direkt
zwischen den Browsern kopiert; der Server erhält weder den privaten Schlüssel
noch die Codes. Die neue Website entschlüsselt den Transfer nur im Browser,
verschlüsselt den Schlüssel mit dem PRF-Ergebnis ihres neuen Passkeys und
registriert diesen beim selben Vault.

Bei lokaler Entwicklung verwendet die UI `localhost` als RP-ID. Neue
Passkeys speichern ihre RP-ID einzeln im Backend. `WEBAUTHN_RP_ID` bleibt als
Fallback für ältere Passkeys ohne RP-ID-Metadaten bestehen. Für lokale
Entwicklung müssen UI-Origin und Backend-Allowlist zusammenpassen, zum Beispiel:

```env
# openai-ui .env.local
VITE_API_PROXY_TARGET=http://localhost:3000

# openai-proxy .env
WEBAUTHN_RP_ID=localhost
WEBAUTHN_ORIGINS=http://localhost:5173
```

Der Backend-Origin muss außerdem in `CORS_ORIGINS` erlaubt sein. Für mehrere
Websites müssen alle Frontend-Origins in `WEBAUTHN_ORIGINS` und `CORS_ORIGINS`
stehen und denselben Vault-Backend verwenden; ein
Vault-Eintrag auf einem anderen Backend wird nicht automatisch übernommen.

Zustände:

| Zustand | Bedeutung | Verhalten |
| --- | --- | --- |
| `disabled` | Default, kein Opt-in | nur lokale Speicherung |
| `enabled-unlocked` | Opt-in + `SK_user` im IndexedDB vorhanden | Vault aktiv, Klartext-Chats verschlüsselt hoch/runter |
| `enabled-locked` | Opt-in, aber `SK_user` fehlt (neues Gerät) | fragt beim Sitzungsstart nach Passkey (4.2) |
| `vault-no-passkey-for-rp-id` | Gemeinsamer Vault vorhanden, aber kein Passkey für diese Website | Einstellungen bieten an, die Website mit einem bestehenden Passkey zu verbinden |

### 4.1 Registrierung / erstes Gerät (nach Opt-in)

1. OIDC-Login ist bereits erfolgt; der Nutzer hat die Funktion im Menü
   aktiviert.
2. Frontend prüft IndexedDB auf `SK_user`. Fehlt er, wird die Einrichtung
   gestartet und der Nutzer gibt einen Namen für diesen Passkey oder dieses
   Gerät ein.
3. Passkey via `navigator.credentials.create()` mit `extensions.prf.eval.first
   = prfSalt` (fester, konfigurierbarer Salt, 32 Byte) anlegen.
4. Falls der Authenticator bei der Registrierung keinen PRF-Output liefert,
   denselben Passkey sofort mit `navigator.credentials.get()` und demselben Salt
   bestätigen, um den Output zu erhalten.
5. PRF-Output (`ikm`) via HKDF zu `K_pass` ableiten.
6. `PK_user/SK_user` (ECDH P-256) erzeugen.
7. `SK_user` (pkcs8) mit `K_pass` (AES-GCM, zufälliger IV) verschlüsseln.
8. `{credentialId, credentialName, credentialPublicKey(spki), publicKey(spki), encryptedSK,
   iv, challenge}` an das Backend senden. `credentialName` erscheint später
   bei der Auswahl auf einem neuen Gerät. `credentialPublicKey` ist der
   WebAuthn-Schlüssel für Assertions; `publicKey` ist der ECDH-Schlüssel zum
   Ableiten des Chat-Schlüssel-Wrappings. `publicKeyAlgorithm` wird als
   `ECDH-P256` gespeichert. Ältere Schlüssel ohne dieses Feld gelten als RSA.
9. `SK_user` in IndexedDB cachen, Zustand -> `enabled-unlocked`.

Beim Ausschalten (Toggle aus) werden nur die lokale Einstellung und der
IndexedDB-Cache via `clearPrivateKey()` geleert. Der gemeinsame Vault und seine
Passkeys bleiben für andere Websites verfügbar. Einzelne Passkeys können in
den Einstellungen entfernt werden; der API-Endpunkt `DELETE /api/zk/keys/me`
löscht weiterhin den gesamten gemeinsamen Schlüsselaccount.

Auf einem bereits entsperrten Gerät kann der Nutzer weitere benannte Passkeys
registrieren. Jeder Passkey erhält eine eigene, mit seinem PRF-Output
verschlüsselte Kopie von `SK_user`; der öffentliche Nutzer-Schlüssel bleibt
dabei gleich.

### 4.2 Login auf neuem Gerät

1. OIDC-Login.
2. Die App fragt `GET /zk/keys/me` ab. Wenn für das Konto bereits ein
   Vault-Schlüssel existiert, zeigt sie die Namen aller registrierten
   Passkeys/Geräte. Der Nutzer wählt eines aus, bevor die App die
   verschlüsselten Chats und Einstellungen auf diesem Gerät entsperrt und synchronisiert. Die
   lokale Einstellung wird erst nach erfolgreichem Entsperren aktiviert.
3. Ist IndexedDB leer, liefert `GET /zk/keys/me` die Credential-IDs und Namen
   sowie den öffentlichen Schlüssel und Algorithmus, aber noch nicht
   `encryptedSK`.
4. Für das gewählte Gerät `POST /zk/keys/assertion-challenge` anfordern und
   `navigator.credentials.get()` mit demselben `prfSalt` aufrufen.
5. Die Assertion einschließlich des Challenges an `POST /zk/keys/assertion`
   senden. Nach erfolgreicher Prüfung liefert ein erneutes `GET /zk/keys/me`
   auch `encryptedSK` und IV.
6. PRF-Output -> `K_pass` (identisch zu 4.1) und `encryptedSK` damit
   entschlüsseln -> `SK_user`.
7. `SK_user` in IndexedDB cachen, Einstellungen und Chats entsperren und die
   Synchronisierung starten.

### 4.3 Chat speichern

1. `K_chat` zufällig erzeugen.
2. `chat`-Objekt serialisieren und mit `K_chat` (AES-GCM) verschlüsseln.
3. `K_chat` mit ephemerem ECDH, HKDF-SHA256 und AES-GCM verpacken -> Hülle
   für sich selbst. Das ephemere P-256 Public Key, der 12-Byte-IV und das
   Chiffrat werden als getrennte Envelope-Felder gespeichert.
4. `{id, ciphertext, iv, envelopes:[{recipient, wrappedKey, iv}], metadata}`
   per `PUT /zk/chats/{id}` hochladen.
5. OPFS-Dateien, auf die der Chat verweist, werden separat mit demselben
   `K_chat` verschlüsselt und als Binärdaten hochgeladen. Dateiinhalte werden
   beim Wiederherstellen eines Chats nicht mitgeladen, sondern erst beim
   Anzeigen, Herunterladen oder Senden an das Modell abgerufen. AES-GCM bindet
   jede Datei zusätzlich an ihre Chat-ID und ihre zufällige Anhang-ID.

### 4.3.1 Einstellungen synchronisieren

Wenn die verschlüsselte Speicherung aktiviert ist, werden die App-Einstellungen
automatisch in einem eigenen Konto-Dokument synchronisiert. API-Schlüssel,
Endpunkte, Modellparameter, Werkzeuge und persönliche Einstellungen werden vor
dem Upload im Browser mit einem zufälligen AES-GCM-Schlüssel verschlüsselt.
Dieser Schlüssel wird mit dem öffentlichen Vault-Schlüssel verpackt. Der Server
speichert nur Chiffrat und Schlüssel-Hülle. Die Opt-in-Option `zkStorage` selbst
bleibt gerätebezogen und wird nicht synchronisiert, damit ein Passkey die
Speicherung nicht ohne ausdrückliche Aktivierung auf einem neuen Gerät
einschaltet. Änderungen werden mit einer Revision abgeglichen.

### 4.3.2 Hauptschlüssel sichern und wiederherstellen

In den Einstellungen kann der Nutzer eine verschlüsselte Sicherungsdatei für
`SK_user` exportieren. Dafür ist eine frische Bestätigung mit einem
registrierten Passkey erforderlich. Der Nutzer wählt zusätzlich ein Kennwort
mit mindestens 16 Zeichen. Der Browser leitet daraus mit PBKDF2-HMAC-SHA-256
(600.000 Iterationen, zufälliger 16-Byte-Salt) einen AES-256-GCM-Schlüssel ab
und verschlüsselt den PKCS#8-Schlüssel mit einer zufälligen 12-Byte-Nonce. Die
Datei enthält Formatversion, Algorithmus, KDF-Parameter, Salt, Nonce und
Chiffrat. Sie enthält weder den privaten Schlüssel im Klartext noch das
Kennwort.

Beim Wiederherstellen entschlüsselt der Browser die Datei nur im Arbeitsspeicher,
prüft den Schlüssel gegen den öffentlichen Vault-Schlüssel des angemeldeten
Kontos und speichert eine nicht exportierbare Kopie im lokalen IndexedDB-Cache.
Der Schlüssel wird dabei nicht an den Server übertragen. Eine falsche
Passphrase, beschädigte Datei oder ein Backup für ein anderes Konto wird
abgewiesen. Datei und Kennwort müssen getrennt aufbewahrt werden: Wer beide
besitzt, kann die verschlüsselten Chats und Einstellungen lesen. Ohne das
Kennwort lässt sich die Sicherung nicht wiederherstellen. Der Wiederherstellungs-
Flow richtet den lokalen Schlüssel-Cache ein; bestehende Passkeys werden dadurch
nicht geändert.

### 4.4 Chat wiederherstellen

1. `GET /zk/chats` (Liste) bzw. `GET /zk/chats/{id}`.
2. Eigene Hülle mit `SK_user` entpacken -> `K_chat`.
3. Chiffrat mit `K_chat` entschlüsseln -> Chat-Objekt.

#### 4.4.1 Verlauf bei Bedarf laden (`general.zkLazyHistory`)

Die zentrale Speicherung kann den kompletten Verlauf aller Chats schnell größer
werden lassen, als `localStorage` im Browser erlaubt. Mit der Option
`general.zkLazyHistory` (Default `false`, nur sichtbar wenn `zkStorage` aktiv
ist) wird deshalb nur noch eine **leichte Chatliste** lokal gespeichert:

* Pro Chat bleiben Titel, Zeitpunkt, Anzahl Nachrichten und eine kurze
  Vorschau der ersten Nutzerfrage erhalten (`ChatVaultDescriptor`).
* Der vollständige Verlauf bleibt ausschließlich im Vault.
* Beim Öffnen eines Chats wird der Verlauf geladen
  (`hydrateVaultChat`), solange im Speicher gehalten und beim nächsten
  Speichern wieder durch den Platzhalter ersetzt.
* Die Suche (`searchVaultChats`) lädt Platzhalter nacheinander aus dem Vault
  und übernimmt nur Treffer in den Zustand, damit die Suche nicht erneut den
  gesamten Verlauf lokal ablegt.
* Platzhalter werden nie hochgeladen (`syncVaultChats` überspringt sie), damit
  ein nicht geladener Verlauf den Vault nicht mit einem leeren Chat
  überschreibt.

### 4.5 Chat teilen

Zum Verpacken von `K_chat` braucht der Absender den **Public Key des
Empfängers**. Da Public Keys nicht geheim sind, ist das ein reines
Discovery-Problem: der Absender muss die stabile `userId` des Empfängers
kennen. Zwei Modelle:

**A. Discovery über den Server (Default, passend zu OIDC/SSO).** Der Server
bietet eine authentifizierte Lookup-Route (siehe 6.1). Ablauf:

1. `GET /zk/keys/lookup?email=<adresse>` -> `{ userId, publicKey }`.
2. `K_chat` lokal mit eigenem `SK_user` entpacken.
3. `K_chat` mit `PK_empf` verpacken (`wrapChatKey`).
4. `POST /zk/chats/{id}/share` mit der neuen Hülle.

Der Lookup muss rate-limitiert und auf bekannte Domains beschränkt sein, damit
keine Nutzer-Enumeration möglich ist. Public Keys sind öffentlich; geschützt
wird, *wer registriert ist*.

**B. Empfänger-initiert (datensparsam).** Ohne globales Verzeichnis teilt der
Empfänger seinen eigenen Public Key, z. B. über einen Teilen-Link
`https://…/#pk=<base64url>` oder durch Einfügen. Der Absender importiert ihn
mit `importPublicKey()` und verpackt `K_chat`. Kein Lookup, keine Enumeration,
aber ein zusätzlicher manueller Schritt.

Die Chat-Oberfläche bietet das Teilen mit bestimmten Personen und separate
Freigabe-Links an. Für bestimmte Personen gibt die absendende Person eine
E-Mail-Adresse ein. Der Empfänger muss die
E-Mail-Suche im Speicher-Menü ausdrücklich freigeben; die Suche akzeptiert nur
verifizierte Adressen aus derselben E-Mail-Domain. Für einen Link erstellt der
Server ein sieben Tage gültiges, widerrufbares Capability-Token und speichert
nur dessen SHA-256-Hash. Der Link enthält das Token und `K_chat` im
URL-Fragment, das der Browser beim Seitenaufruf nicht an den Server sendet. Zur
Einlösung schickt die App das Token im POST-Body. Beim Öffnen entschlüsselt der
Browser den Chat und seine verfügbaren Anhänge und importiert eine lokale Kopie.

### 4.6 Migration bestehender lokaler Chats

Beim ersten Entsperren werden vorhandene `CHAT_HISTORY`-Einträge aus
`localStorage` gelesen, verschlüsselt und in den Vault hochgeladen. Erst nach
erfolgreichem Upload bleiben sie außerdem lokal im Browser erhalten. Die
Verschlüsselung schützt die zentrale Speicherung und den Transport zum Vault.

## 5. Datenmodell (Server)

Der Server kennt nur Chiffrat und öffentliche Schlüssel.

```
user_keys
  user_id           string  PK
  credential_id     bytes   unique
  credentials       array   (credential_id, name, credential_public_key,
                             encrypted_sk, encrypted_sk_iv, timestamps)
  credential_public_key bytes (WebAuthn credential, from attestation)
  public_key        bytes   (SPKI, Klartext)
  encrypted_sk      bytes   (AES-GCM)
  encrypted_sk_iv   bytes
  created_at        ts
  updated_at        ts

chats
  id                uuid    PK
  owner_id          string
  ciphertext        blob    (AES-GCM über den serialisierten Chat)
  iv                bytes
  metadata_ct       blob    (optional: verschlüsselter Titel/Zeit)
  metadata_iv       bytes
  rev               int     (monotone Revision für Konflikte)
  created_at / updated_at

chat_keys                       -- Multi-Recipient Key Header
  chat_id           uuid  FK
  recipient_id      string FK
  envelope_algorithm string (RSA legacy oder ECDH-P256-HKDF-SHA256-AES-256-GCM)
  ephemeral_public_key bytes (nur bei ECDH)
  wrapped_key       blob  (RSA-OAEP legacy oder AES-GCM(K_chat))
  wrapped_key_iv    bytes (12 Byte bei ECDH)
  is_owner          bool
  created_at        ts
  PK (chat_id, recipient_id)

zk_attachments.files/chunks     -- GridFS, opaque attachment IDs
  metadata.chatId               string
  metadata.attachmentId         string
  data                          AES-GCM ciphertext (including the IV)
```

Sichtbarkeitsregel: Ein Nutzer darf einen Chat lesen/ändern, wenn ein
`chat_keys`-Eintrag für ihn existiert. Der Server nutzt das ausschließlich zur
Autorisierung, nicht zur Entschlüsselung.

## 6. Backend-API-Design

Alle Endpunkte unter `/api/zk`. Authentifizierung per OIDC-Bearer-Token bzw.
Session-Cookie (wie der bestehende Proxy). JSON-Endpunkte verwenden
`application/json`; Anhänge werden als `application/octet-stream` übertragen.
Der Server prüft WebAuthn-Assertions, aber
niemals die Verschlüsselung von Chats oder privaten Schlüsseln. Er validiert
Größen, IDs und Berechtigungen.

### 6.1 Nutzerschlüssel

`POST /api/zk/keys/registration-challenge`
-> `{challenge: base64url}` (32 Byte, kurzlebig)

`POST /api/zk/keys`

```
{ credentialId, credentialPublicKey, publicKeyAlgorithm, publicKey,
  encryptedSk, encryptedSkIv, challenge }
-> 201 { userId, createdAt }
```

`POST /api/zk/keys/assertion-challenge`
-> `{challenge}` (an `credentialId` gebunden)

`POST /api/zk/keys/assertion`

```
{ credentialId, challenge, authenticatorData, clientDataJSON, signature }
-> 204
```

`GET /api/zk/keys/me`
-> `{ userId, credentialId, publicKeyAlgorithm, publicKey }`; after a fresh
   WebAuthn assertion it also includes `{ encryptedSk, encryptedSkIv }`.

`GET /api/zk/keys/{userId}/public-key`
-> `{ userId, publicKeyAlgorithm, publicKey }`

`GET /api/zk/keys/lookup?email=<adresse>` (Discovery zum Teilen)
-> `{ userId, publicKeyAlgorithm, publicKey }`
-> `404 not_found`, wenn die Identität nicht registriert ist

Hinweis: `encryptedSk` wird nur an den Eigentümer ausgeliefert. Andere erhalten
ausschließlich `publicKey`, damit sie einen Chat teilen können. Der Lookup ist
rate-limitiert und auf die eigene(n) OIDC-Domain(s) beschränkt (keine
Nutzer-Enumeration). Er findet nur Konten mit verifizierter E-Mail-Adresse,
deren Profilfreigabe aktiv ist. Alternativ kann auf den Lookup verzichtet und
der Public Key empfänger-initiiert geteilt werden (siehe 4.5 B).

`PATCH /api/zk/keys/me/identity-disclosure`
Body `{ identityDisclosure: "subject" | "profile" }` -> `200`

`GET /api/zk/keys/me` liefert `{ registered: false }` mit Status `404`, solange
der Nutzer noch kein Opt-in durchgeführt hat.

`DELETE /api/zk/keys/me`
-> `204` (Opt-out: entfernt Schlüsselmaterial; Vault-Daten bleiben bis zur
expliziten Löschung bestehen und werden dann unzugänglich)

### 6.2 Chats

`GET /api/zk/chats`
-> `[{ id, ownerId, updatedAt, rev }]` (ohne Chiffrat)

`GET /api/zk/chats/{id}`
-> `{ id, ownerId, rev, ciphertext, iv, metadataCt, metadataIv, envelopes:[{recipientId, envelopeAlgorithm, ephemeralPublicKey, wrappedKey, wrappedKeyIv}] }`

`PUT /api/zk/chats/{id}`

```
{ ciphertext, iv, metadataCt, metadataIv, selfEnvelope:{envelopeAlgorithm, ephemeralPublicKey, wrappedKey, wrappedKeyIv}, baseRev? }
-> 201 neu / 200 aktualisiert
-> 409 { currentRev } bei Konflikt (Last-Write-Wins oder Client-Merge)
```

`POST /api/zk/chats/{id}/share`

```
{ recipientId, envelopeAlgorithm, ephemeralPublicKey, wrappedKey, wrappedKeyIv }
-> 201
-> 403 wenn der Aufrufer selbst keine Hülle besitzt
```

`POST /api/zk/chats/{id}/share-link`
-> `201 { token, expiresAt }` (nur Owner; sieben Tage gültig)

`POST /api/zk/chats/{id}/share-link/revoke`
Body `{ token }` -> `204` (nur Owner)

`POST /api/zk/public-shares/redeem`
Body `{ token }` -> Chat-Chiffrat ohne Schlüssel-Hüllen

`POST /api/zk/public-shares/redeem-attachment`
Body `{ token, attachmentId }` -> binäre Anhang-Chiffratdaten

`POST /api/zk/chats/{id}/revoke`
```
{ recipientId } -> 204 (Server löscht die Hülle des Empfängers)
```

`DELETE /api/zk/chats/{id}`
-> 204 (nur Owner).

`GET /api/zk/chats/{id}/attachments/{attachmentId}`
-> binäre AES-GCM-Chiffratdaten (jeder Chat-Empfänger mit Envelope)

`HEAD /api/zk/chats/{id}/attachments/{attachmentId}`
-> `204`, wenn vorhanden (nur Berechtigung prüfen, ohne Inhalt zu laden)

`PUT /api/zk/chats/{id}/attachments/{attachmentId}`
`Content-Type: application/octet-stream`, Body enthält IV und Chiffrat
-> 204 (nur Owner; höchstens 100 MiB)

`DELETE /api/zk/chats/{id}/attachments/{attachmentId}`
-> 204 (nur Owner). Das Frontend entfernt außerdem die Verweise im Chat.

### 6.3 Fehlerformat

`{ "error": { "code": "...", "message": "..." } }` mit
`400 invalid_payload`, `401 unauthenticated`, `403 forbidden`,
`404 not_found`, `409 conflict`, `413 payload_too_large`,
`429 rate_limited`.

### 6.4 Grenzen und Aufbewahrung

- Chat-Chiffrat ist auf 5 MB begrenzt. Einzelne verschlüsselte Anhänge werden
  getrennt in MongoDB GridFS gespeichert und sind auf 100 MiB begrenzt.
- ECDH-Hüllen verwenden einen etwa 91 Byte großen P-256-SPKI-Public-Key,
  12 Byte IV und 48 Byte Chiffrat.
  RSA-OAEP bleibt für vorhandene Schlüssel lesbar und darf bis zu 1024 Byte groß
  sein. `credentialId` bleibt < 1024 Byte.
- Rate Limit je Nutzer für Schreibzugriffe.
- Kein serverseitiges Logging von Request-Bodies.

## 7. Sicherheitsbetrachtungen

- **PRF-Salt** ist öffentlich und darf konstant sein; er ist kein Secret.
  Konfigurierbar über eine Konstante, damit er bei Bedarf rotiert werden kann.
- **Passkey erforderlich:** Ohne PRF-Unterstützung wird Zero-Knowledge nicht
  aktiviert; das Feature fällt sauber auf lokale Speicherung zurück.
- **Schlüsselrotation:** `POST /api/zk/keys/rotate` (re-encrypt `SK_user` mit
  neuer `K_pass`, neue `credentialId`). Alle Chats bleiben gültig, da `K_chat`
  nur mit `PK_user` verpackt ist.
- **Verifikation:** Der Server muss WebAuthn-Assertions kryptografisch prüfen.
  Sonst könnte ein Angreifer `encryptedSK` abrufen und offline angreifen. Das
  PRF-Ergebnis selbst verlässt den Authenticator nie, aber der Server darf
  `encryptedSK` nur nach gültiger Assertion herausgeben.
- **Forward Secrecy:** Nicht vorhanden. Bei Verlust des Passkeys sind die
  Chats nicht wiederherstellbar (dokumentiert; optional Recovery-Key).
- **Kein Tracking:** Chiffrat-IDs sind zufällige UUIDs.

## 8. Umsetzungsplan (Frontend, dieses Repo)

1. **Krypto-Modul** `src/chat/utils/zeroKnowledgeCrypto.ts`
   - `deriveKeyFromPrf`, `encryptPrivateKey`, `decryptPrivateKey`
   - `generateChatKey`, `encryptChat`, `decryptChat`
   - `wrapKeyForRecipient`, `unwrapKeyWithPrivateKey`
   - base64url-Helfer, `generateUserKeyPair`.
2. **Passkey-Modul** `src/chat/utils/webauthn.ts`
   - `registerPasskey`, `assertPasskey`, `isPrfSupported`.
3. **Keystore** `src/chat/utils/zeroKnowledgeKeystore.ts`
   - IndexedDB-Cache für `SK_user` (`savePrivateKey`, `loadPrivateKey`,
     `clearPrivateKey`).
4. **Vault-Client** `src/chat/service/chatVault.ts`
   - typisierter API-Client für `/api/zk/...` mit CSRF/Credentials.
5. **Opt-in-Schalter** in den Einstellungen, Bereich „Datenschutz & Speicher“
   (`src/chat/settings/sections/PrivacySection.tsx`, Logik im Hook
   `src/chat/settings/privacy/useZkVault.ts`)
   - neue Option `general.zkStorage` (Default `false`) in
     `context/types.ts` + `initState.ts`.
   - Toggle „Verschlüsselte geräteübergreifende Speicherung“: beim Einschalten
     Registrierung/enable, beim Ausschalten Opt-out + `clearPrivateKey()`.
   - Zustandsanzeige des `enabled-locked`-Falls („entsperren“).
6. **Integration** in Chat-Provider/History: Beim Aktivieren werden vorhandene
   lokale Chats verschlüsselt hochgeladen. Remote-Chats werden beim Entsperren
   geladen; spätere Änderungen und lokale Löschungen werden synchronisiert.
   Bei gleichen IDs ersetzt beim Wiederherstellen der Vault die lokale Version;
   lokale Chats ohne Remote-Gegenstück werden migriert. Gleichzeitige Änderungen
   werden mit `rev` nach dem Last-Write-Wins-Prinzip aufgelöst. Teilen mit
   registrierten Personen und Capability-Links stehen im Chat-Menü bereit.
   - Zusatzoption `general.zkLazyHistory` (Default `false`, sichtbar bei
     aktivem `zkStorage`): hält lokal nur die leichte Chatliste und lädt
     Verläufe bei Bedarf aus dem Vault (siehe 4.4.1).
7. **Tests** unter `src/chat/utils/__tests__` und `src/chat/service/__tests__`
   (Roundtrips, Fehlerfälle, Envelope-Sharing, API-Vertrag, Lazy-History).

## 9. Noch offene Punkte

- Neue Nutzerschlüssel verwenden ECDH P-256. Vorhandene RSA-OAEP-Schlüssel
  werden anhand des gespeicherten Algorithmus weiter unterstützt.
- Aufbewahrung/Recovery bei Passkey-Verlust.
