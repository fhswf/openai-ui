# Eigene GPTs

Eigene GPTs sind Assistenten, die Nutzer in den Einstellungen im Bereich
„Eigene GPTs“ anlegen. Jedes GPT
hat einen eigenen **System-Prompt** und kann optional eigene Einstellungen für
Modell, Tools, Dokumente und Skills mitbringen. GPTs erscheinen im Menü „Neuer Chat“
und können beim Teilen über die PWA ausgewählt werden.

Dieses Dokument beschreibt das Verhalten für alle, die die Funktion betreuen,
erklären oder weiterentwickeln. Die API für Share-Links steht separat in
[custom-gpt-share-links.md](custom-gpt-share-links.md).

## 1. Der System-Prompt

Der System-Prompt ist die feste Anweisung, mit der das GPT jedes Gespräch
beginnt, z. B. „Du bist ein Tutor für Mathe 1. Erkläre Schritt für Schritt und
verrate die Lösung nicht sofort.“ Er wird als erste Nachricht mit der Rolle
`system` an das Modell geschickt und im Chat nicht angezeigt.

- **Chats nutzen immer den aktuellen Prompt.** Beim Anlegen eines Chats wird
  der Prompt zwar in die erste Nachricht kopiert, beim Senden ersetzt die App
  diese Kopie aber durch den aktuellen Prompt des GPTs. Änderungen am Prompt
  wirken also auch in bestehenden Chats.
- Ist der Prompt leer oder wurde das GPT gelöscht, bleibt die gespeicherte
  Kopie erhalten.
- Mit „Nur aus dem Wissen antworten“ (siehe 2.4) wird an den Prompt eine feste
  englische Anweisung angehängt. Der Prompt selbst bleibt unverändert.
- Verwendet das GPT Skills (siehe 2.5), hängt die App auch deren Katalog und
  die Anweisungen bereits geladener Skills an.
- Für Inhalte, die über die PWA geteilt werden, gibt es zusätzlich „Zweck für
  geteilte Inhalte“ und „Titel der Teilen-Aktion“.

## 2. Einstellungen pro GPT

Alle Einstellungen gelten **nur in Chats mit diesem GPT**. Chats ohne GPT senden
unverändert dieselben Anfragen wie zuvor; das ist durch Tests abgesichert.

Grundregel für alle optionalen Felder: **nicht gesetzt = globale Einstellung**.
Ausnahme sind Skills, die es nur in GPTs gibt: nicht gesetzt = keine Skills.

| Feld | Wirkung | Nicht gesetzt |
|---|---|---|
| Modell, Reasoning-Stufe | ersetzen das globale Modell bzw. die Stufe | globale Werte |
| Tools | ersetzen die global aktiven Tools (nur Namen werden gespeichert) | global aktive Tools |
| Dokumentsammlungen | ersetzen die global aktiven Sammlungen | global aktive Sammlungen |
| Skills | alle Skills der Bibliothek oder nur ausgewählte | keine Skills |

Eine **leere** Tool- bzw. Sammlungsliste bedeutet „bewusst keine“, nicht
„global“.

### 2.1 Bearbeiten in den Einstellungen

Der Bereich „Eigene GPTs“ zeigt zuerst eine **Liste**. Jede Zeile enthält Icon,
Name und eine Kurzbeschreibung aus Modell, Tools, Sammlungen, Skills und „Bot
beginnt“; Favoriten tragen einen Stern. Unter der Liste stehen „Anlegen“ und
„Importieren“. Ein neues GPT öffnet sich direkt zum Bearbeiten. Darunter folgt
die Skill-Bibliothek (siehe 2.5).

- **Desktop:** Jede Zeile hat „Bearbeiten“ und ein ⋯-Menü (Teilen, Exportieren,
  Duplizieren, nach oben/unten, Löschen). „Bearbeiten“ ersetzt die Liste durch
  den Editor mit den Gruppen Darstellung, Anweisungen, Modell, Tools & Wissen
  und Teilen; „← Alle GPTs“ führt zurück.
- **Mobil:** Ein Tipp auf ein GPT öffnet eine eigene Seite. Alle Felder stehen
  dort direkt in Gruppen (Allgemein, Anweisungen, Modell, Tools & Wissen,
  Teilen), es gibt keine weiteren Unterseiten. Die Aktionen zum Sortieren,
  Teilen, Exportieren, Duplizieren und Löschen stehen am Ende der Seite.

Änderungen werden sofort gespeichert, einen Speichern-Knopf gibt es nicht.

### 2.2 Bearbeiten im Chat

Im Chat mit einem GPT zeigen Modellauswahl (Chip mit GPT-Name und Modell),
Tools-Menü und Dokumente-Menü die Einstellungen des GPTs. Änderungen dort werden
**im GPT gespeichert** und gelten damit für alle Chats mit diesem GPT. Ein
Hinweis im jeweiligen Menü weist darauf hin. Die Antworten im Chat tragen den
Namen des GPTs.

### 2.3 Fallbacks

Fehlt etwas, schlägt die Anfrage nicht fehl. Die App weicht aus und zeigt eine
Info (blauer Punkt am Modell-Chip, Text im Dropdown):

- **Modell nicht verfügbar** → das globale Standardmodell wird verwendet.
- **Tool gelöscht** → wird übersprungen.
- **MCP-Anmeldung fehlt** → das MCP-Tool wird übersprungen.
- **Dokumentsammlung gelöscht** → wird übersprungen.
- **Skill gelöscht** → wird übersprungen. Löscht man einen Skill in den
  Einstellungen, entfernt die App ihn auch aus allen GPTs.

Im Editor erscheinen nicht mehr verfügbare Modelle, Tools und Sammlungen
markiert und lassen sich abwählen. Verweigert der Sammlungs-Server den Zugriff
(z. B. ohne AI-Hub-Key), werden Sammlungen als „nicht erreichbar“ angezeigt;
die Auswahl im GPT bleibt erhalten.

### 2.4 Wissensbasis

- Gespeichert werden die **IDs** der Sammlungen (`knowledgeStoreIds`), nicht
  ihre Namen.
- „Nur aus dem Wissen antworten“ (`knowledgeOnly`) hängt eine Anweisung an den
  System-Prompt: Das Modell soll immer zuerst suchen, nur aus den Dokumenten
  antworten, nur tatsächlich verwendete Auszüge zitieren und sagen, wenn die
  Dokumente die Antwort nicht enthalten. Die Anweisung wirkt nur, wenn das GPT
  eigene Sammlungen hat und mindestens eine davon erreichbar ist.
- Die Dokumentsuche verteilt die 8 Ergebnisplätze fair auf alle aktiven
  Sammlungen, damit eine kleine Sammlung nicht von einer großen verdrängt wird.

### 2.5 Skills

Ein Skill ist eine wiederverwendbare Anweisung für eine bestimmte Aufgabe, z. B.
Zitieren nach APA. Skills liegen in einer gemeinsamen Bibliothek; ein GPT
verweist nur auf ihre IDs. Eine Änderung am Skill wirkt deshalb in allen GPTs,
die ihn verwenden. Im normalen Chat ohne GPT gibt es keine Skills.

#### Aufbau

| Feld | Zweck | Grenze |
|---|---|---|
| Name | technischer Name in Kleinbuchstaben mit Bindestrichen, eindeutig; andere Zeichen werden beim Tippen umgewandelt | 64 Zeichen |
| Beschreibung | sagt dem Modell, **wann** der Skill gebraucht wird | 1024 Zeichen |
| Anweisungen | was das Modell dann tun soll, Markdown möglich | – |

Ein Skill darf 50 KB groß sein, die ganze Bibliothek 300 KB. Beim Import werden
die Grenzen geprüft; im Editor färbt sich die Größenanzeige über 50 KB rot, das
Speichern verhindert sie nicht. Skills ohne Beschreibung oder Anweisungen sind
als unvollständig markiert und werden dem Modell nicht angeboten.

#### Auswahl im GPT

In der Gruppe „Tools & Wissen“, gespeichert im Feld `skills`:

- „Skills verwenden“ aus: `undefined`, keine Skills.
- „Skills verwenden“ an: `"all"`, auch später angelegte Skills gelten.
- „Nur bestimmte Skills“: Liste von IDs. Eine leere Liste bedeutet „keine“.

#### Ablauf im Chat

1. Der System-Prompt enthält einen Katalog mit Name und Beschreibung der Skills,
   aber nicht ihre Anweisungen. Das spart Tokens.
2. Passt ein Skill zur Frage, ruft das Modell die Funktion `load_skill` auf. Die
   App führt sie im Browser aus und schickt die Anweisungen als Ergebnis zurück.
   Das Modell entscheidet selbst; eine gute Beschreibung ist deshalb wichtig.
3. **Geladene Skills bleiben im Chat aktiv.** Anfragen enthalten nur die Texte
   des Verlaufs, keine früheren Tool-Ergebnisse. Die App erkennt geladene Skills
   an den Einträgen `skill_call` in `message.toolsUsed` und hängt ihre aktuellen
   Anweisungen an den System-Prompt. Im Katalog stehen sie dann nicht mehr.

Unter den Antworten steht „Skill“, wenn einer geladen wurde, und „Aktiver Skill“
(`skill_active`), wenn die Anweisungen eines früher geladenen Skills mitgeschickt
wurden. Ob das Modell sie für diese Antwort gebraucht hat, weiß die App nicht.
In `toolsUsed` steht nie der Anweisungstext, damit er weder den Browser-Speicher
füllt noch in Gruppenchats weitergegeben wird.

Zusammen mit „Nur aus dem Wissen antworten“ bestimmen Skills nur Vorgehen, Format
und Stil. Die Fakten müssen weiter aus den Dokumenten kommen.

**Dateien:** Skills lassen sich einzeln als Markdown-Datei im Format SKILL.md
importieren und exportieren. Aus dem Kopf der Datei liest die App nur `name` und
`description`, andere Felder ignoriert sie. Ist der Name schon vergeben, bekommt
der neue Skill eine Nummer, z. B. `zitieren-2`.

**Mit KI erstellen:** Man beschreibt in einem Satz, was der Skill können soll. Das
in den Einstellungen gewählte Modell schreibt Name, Beschreibung und Anweisungen.
Die App prüft und speichert den Skill und öffnet ihn zum Bearbeiten. Gesendet
wird nur der eingegebene Text, kein Chatverlauf.

## 3. Komfort

- **Favoriten** stehen im Menü „Neuer Chat“ ganz oben.
- **Reihenfolge** (nach oben/unten) bestimmt die Reihenfolge in der GPT-Liste, im Menü
  „Neuer Chat“ und in der Auswahl beim Teilen.
- **Standard zum Teilen**: dieses GPT ist beim Teilen über die PWA
  vorausgewählt (`general.defaultCustomGptId`, es gibt genau eines).
- **Icon und Farbe** aus einer festen Auswahl; unbekannte Werte fallen auf ✨
  in Grau zurück.
- **Duplizieren** kopiert alle Einstellungen, aber nicht Favorit und Standard.
- Namen sind auf 32 Zeichen begrenzt.

## 4. Weitergeben

### 4.1 Datei-Export und -Import

Format `kimpuls-custom-gpt`. Mit Skills hat die Datei Version 2, ohne Skills
weiter Version 1, damit auch ältere App-Versionen sie importieren können:

```json
{
  "format": "kimpuls-custom-gpt",
  "version": 2,
  "exportedAt": "2026-12-04T10:00:00.000Z",
  "gpt": {
    "name": "Mathe-Tutor",
    "systemPrompt": "…",
    "sharePurpose": "…",
    "shareTitle": "…",
    "botStarts": true,
    "model": "gpt-6-luna",
    "reasoningEffort": "medium",
    "tools": ["Web Search"],
    "icon": "book",
    "color": "teal"
  },
  "knowledge": { "collectionNames": ["Skript Mathe"], "knowledgeOnly": true },
  "skills": [
    { "name": "zitieren-nach-apa", "description": "…", "instructions": "…" }
  ]
}
```

- **Nicht exportiert** werden ID, Favorit, Standard zum Teilen und die
  Sammlungs-IDs. Sammlungen erscheinen nur als **Namen** im Hinweisblock
  `knowledge`, weil fremde Sammlungen beim Empfänger nicht zugänglich sind.
- **Keine Zugangsdaten:** Tools werden nur über ihre Namen referenziert;
  MCP-Tokens bleiben beim Absender.
- **Skills** werden mit vollem Inhalt eingebettet, aber nur die, die das GPT
  verwenden darf. Unvollständige Skills bleiben weg.
- Der **Import** prüft jede Datei: Format, Version (neuere Versionen werden
  abgelehnt), Pflichtfelder Name und System-Prompt, Typen aller Felder, erlaubte
  Reasoning-Stufen, Namenslänge. Ungültige optionale Werte werden verworfen.
  Das importierte GPT bekommt immer eine neue ID; Sammlungen werden nicht
  zugeordnet, stattdessen zeigt die App einen Hinweis mit den Namen.
- **Skills beim Import:** Ist ein Skill unvollständig oder zu groß, wird die ganze
  Datei abgelehnt, sonst würde das GPT unbemerkt anders arbeiten. Ein Skill mit
  gleichem Namen und Inhalt wird wiederverwendet, einer mit anderem Inhalt als
  nummerierte Kopie angelegt. Vorhandene Skills werden nie überschrieben. Das GPT
  bekommt immer eine feste Liste der mitgelieferten Skills, auch wenn es beim
  Absender alle verwenden durfte. So kann es nicht die eigene Bibliothek laden.

### 4.2 Teilen per Link

„GPT teilen“ erzeugt einen verschlüsselten Link mit wählbarer Gültigkeit (1, 7
oder 30 Tage). Der Schlüssel steht nur im URL-Fragment, der Server speichert
ausschließlich Chiffrat. Beim Öffnen zeigt die App eine Vorschau und übernimmt
das GPT erst nach „Zu meinen GPTs hinzufügen“. Dabei gelten dieselben Prüfungen
wie beim Datei-Import.

Der Dialog nennt die Skills, die mitgeteilt werden. Die Vorschau zeigt sie samt
Anweisungen, denn sie wirken wie ein System-Prompt. Ein Link fasst höchstens
64 KiB Chiffrat, das sind rund 48 KB Inhalt. Ist das GPT größer, bietet der Dialog
stattdessen den Datei-Export an.

Das Backend dafür muss `openai-proxy` bereitstellen, siehe
[custom-gpt-share-links.md](custom-gpt-share-links.md). Bis dahin meldet die App
„Teilen per Link ist noch nicht verfügbar“.

## 5. Speicherung und Synchronisierung

GPTs liegen in `options.general.customGpts` im Browser, Skills in
`options.general.skills`. Ist der Browser-Speicher voll, meldet die App, dass die
Einstellungen nicht gespeichert werden konnten. Mit aktiviertem
verschlüsseltem Speicher werden die Einstellungen vollständig synchronisiert,
also alle GPT-Felder, die Skills, das Standard-GPT zum Teilen und die Registry der
Dokumentsammlungen. Hochgeladen wird nach jeder Änderung (entprellt), andere
Geräte übernehmen den Stand beim nächsten Entsperren bzw. Neuladen. Bei
gleichzeitigen Änderungen gewinnt die zuletzt gespeicherte.

## 6. Einstieg in den Code

| Datei | Inhalt |
|---|---|
| `src/chat/context/types.ts` | Typen `CustomGpt` und `Skill`, `GeneralOptions.defaultCustomGptId` |
| `src/chat/utils/customGptSettings.ts` | Auflösung pro Chat: Prompt, Modell, Tools, Sammlungen, Skills, Fallbacks, „Nur aus dem Wissen“ (`resolveCustomGptRequest`) |
| `src/chat/service/openai.ts` | `createResponse` nutzt `resolveCustomGptRequest` vor jeder Anfrage |
| `src/chat/service/clientTools.ts` | Funktionen, die der Browser ausführt: Dokumentsuche und `load_skill` |
| `src/chat/utils/skills.ts` | Grenzen, Namen, Katalog, geladene Skills, Auswahl pro GPT |
| `src/chat/utils/skillMd.ts`, `src/chat/utils/skillImport.ts` | Format SKILL.md und Import-Prüfung |
| `src/chat/service/generateSkill.ts` | Skill vom Modell schreiben lassen |
| `src/chat/hooks/useSkills.ts` | Hook zum Lesen und Ändern der Skills |
| `src/chat/utils/customGpts.ts` | Listenoperationen: Duplizieren, Sortieren, Favoriten, Standard zum Teilen |
| `src/chat/utils/customGptAppearance.ts`, `src/chat/CustomGptIcon.tsx` | Icon und Farbe |
| `src/chat/utils/customGptTransfer.ts` | Exportformat, Import-Prüfung und Übernahme der Skills |
| `src/chat/service/customGptShare.ts` | Verschlüsselte Share-Links |
| `src/chat/hooks/useCustomGpts.ts` | Hook zum Lesen und Ändern der GPTs |
| `src/chat/settings/sections/GptsSection.tsx` | Bereich „Eigene GPTs“: Listen oder Editor (GPT, Skill), je nach Navigationsstapel |
| `src/chat/settings/skills/` | Skill-Liste und -Editor, Import, Auswahl im GPT (`GptSkillsField.tsx`) |
| `src/chat/settings/gpts/GptList.tsx` | Liste, ⋯-Menü, Anlegen und Import |
| `src/chat/settings/gpts/GptEditor.tsx`, `src/chat/settings/gpts/MobileGptEditor.tsx` | Editor für Desktop bzw. Mobil |
| `src/chat/settings/gpts/useGptActions.ts` | Aktionen eines GPTs (Sortieren, Favorit, Standard, Export, Duplizieren, Löschen) |
| `src/chat/settings/gpts/describeCustomGpt.ts` | Kurzbeschreibung in der Liste |
| `src/chat/CustomGptTextFields.tsx`, `src/chat/CustomGptModelFields.tsx`, `src/chat/CustomGptToolsField.tsx`, `src/chat/CustomGptKnowledgeField.tsx`, `src/chat/CustomGptAppearanceField.tsx` | Einzelne Felder, von beiden Editoren genutzt |
| `src/chat/CustomGptShareDialog.tsx`, `src/chat/CustomGptShareHandler.tsx` | Teilen-Dialog und Vorschau beim Öffnen |
| `src/chat/ModelSelector.tsx`, `src/chat/MessageHeader.tsx`, `src/chat/DocumentsMenu.tsx` | Anzeige und Bearbeitung im Chat |

Die Unit-Tests liegen jeweils im benachbarten `__tests__`-Ordner,
insbesondere `customGptSettings.test.ts`, `customGptTransfer.test.ts`,
`skills.test.ts`, `service/__tests__/createResponse.test.ts` (Requests mit und
ohne GPT) und `service/__tests__/clientToolLoop.test.ts` (Skills und
Dokumentsuche). Den ganzen Ablauf mit Skills prüft
`playwright/tests/authorized/skills.spec.ts`.
