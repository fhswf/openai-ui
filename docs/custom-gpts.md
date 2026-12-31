# Eigene GPTs

Eigene GPTs sind Assistenten, die Nutzer in den Einstellungen im Bereich
„Eigene GPTs“ anlegen. Jedes GPT
hat einen eigenen **System-Prompt** und kann optional eigene Einstellungen für
Modell, Tools und Dokumente mitbringen. GPTs erscheinen im Menü „Neuer Chat“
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
- Für Inhalte, die über die PWA geteilt werden, gibt es zusätzlich „Zweck für
  geteilte Inhalte“ und „Titel der Teilen-Aktion“.

## 2. Einstellungen pro GPT

Alle Einstellungen gelten **nur in Chats mit diesem GPT**. Chats ohne GPT senden
unverändert dieselben Anfragen wie zuvor; das ist durch Tests abgesichert.

Grundregel für alle optionalen Felder: **nicht gesetzt = globale Einstellung**.

| Feld | Wirkung | Nicht gesetzt |
|---|---|---|
| Modell, Reasoning-Stufe | ersetzen das globale Modell bzw. die Stufe | globale Werte |
| Tools | ersetzen die global aktiven Tools (nur Namen werden gespeichert) | global aktive Tools |
| Dokumentsammlungen | ersetzen die global aktiven Sammlungen | global aktive Sammlungen |

Eine **leere** Tool- bzw. Sammlungsliste bedeutet „bewusst keine“, nicht
„global“.

### 2.1 Bearbeiten in den Einstellungen

Der Bereich „Eigene GPTs“ zeigt zuerst eine **Liste**. Jede Zeile enthält Icon,
Name und eine Kurzbeschreibung aus Modell, Tools, Sammlungen und „Bot
beginnt“; Favoriten tragen einen Stern. Unter der Liste stehen „Anlegen“ und
„Importieren“. Ein neues GPT öffnet sich direkt zum Bearbeiten.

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

Format `kimpuls-custom-gpt`, Version 1:

```json
{
  "format": "kimpuls-custom-gpt",
  "version": 1,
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
  "knowledge": { "collectionNames": ["Skript Mathe"], "knowledgeOnly": true }
}
```

- **Nicht exportiert** werden ID, Favorit, Standard zum Teilen und die
  Sammlungs-IDs. Sammlungen erscheinen nur als **Namen** im Hinweisblock
  `knowledge`, weil fremde Sammlungen beim Empfänger nicht zugänglich sind.
- **Keine Zugangsdaten:** Tools werden nur über ihre Namen referenziert;
  MCP-Tokens bleiben beim Absender.
- Der **Import** prüft jede Datei: Format, Version (neuere Versionen werden
  abgelehnt), Pflichtfelder Name und System-Prompt, Typen aller Felder, erlaubte
  Reasoning-Stufen, Namenslänge. Ungültige optionale Werte werden verworfen.
  Das importierte GPT bekommt immer eine neue ID; Sammlungen werden nicht
  zugeordnet, stattdessen zeigt die App einen Hinweis mit den Namen.

### 4.2 Teilen per Link

„GPT teilen“ erzeugt einen verschlüsselten Link mit wählbarer Gültigkeit (1, 7
oder 30 Tage). Der Schlüssel steht nur im URL-Fragment, der Server speichert
ausschließlich Chiffrat. Beim Öffnen zeigt die App eine Vorschau und übernimmt
das GPT erst nach „Zu meinen GPTs hinzufügen“. Dabei gelten dieselben Prüfungen
wie beim Datei-Import.

Das Backend dafür muss `openai-proxy` bereitstellen, siehe
[custom-gpt-share-links.md](custom-gpt-share-links.md). Bis dahin meldet die App
„Teilen per Link ist noch nicht verfügbar“.

## 5. Speicherung und Synchronisierung

GPTs liegen in `options.general.customGpts` im Browser. Mit aktiviertem
verschlüsseltem Speicher werden die Einstellungen vollständig synchronisiert,
also alle GPT-Felder, das Standard-GPT zum Teilen und die Registry der
Dokumentsammlungen. Hochgeladen wird nach jeder Änderung (entprellt), andere
Geräte übernehmen den Stand beim nächsten Entsperren bzw. Neuladen. Bei
gleichzeitigen Änderungen gewinnt die zuletzt gespeicherte.

## 6. Einstieg in den Code

| Datei | Inhalt |
|---|---|
| `src/chat/context/types.ts` | Typ `CustomGpt`, `GeneralOptions.defaultCustomGptId` |
| `src/chat/utils/customGptSettings.ts` | Auflösung pro Chat: Prompt, Modell, Tools, Sammlungen, Fallbacks, „Nur aus dem Wissen“ (`resolveCustomGptRequest`) |
| `src/chat/service/openai.ts` | `createResponse` nutzt `resolveCustomGptRequest` vor jeder Anfrage |
| `src/chat/utils/customGpts.ts` | Listenoperationen: Duplizieren, Sortieren, Favoriten, Standard zum Teilen |
| `src/chat/utils/customGptAppearance.ts`, `src/chat/CustomGptIcon.tsx` | Icon und Farbe |
| `src/chat/utils/customGptTransfer.ts` | Exportformat und Import-Prüfung |
| `src/chat/service/customGptShare.ts` | Verschlüsselte Share-Links |
| `src/chat/hooks/useCustomGpts.ts` | Hook zum Lesen und Ändern der GPTs |
| `src/chat/settings/sections/GptsSection.tsx` | Bereich „Eigene GPTs“: Liste oder Editor, je nach Navigationsstapel |
| `src/chat/settings/gpts/GptList.tsx` | Liste, ⋯-Menü, Anlegen und Import |
| `src/chat/settings/gpts/GptEditor.tsx`, `src/chat/settings/gpts/MobileGptEditor.tsx` | Editor für Desktop bzw. Mobil |
| `src/chat/settings/gpts/useGptActions.ts` | Aktionen eines GPTs (Sortieren, Favorit, Standard, Export, Duplizieren, Löschen) |
| `src/chat/settings/gpts/describeCustomGpt.ts` | Kurzbeschreibung in der Liste |
| `src/chat/CustomGptTextFields.tsx`, `src/chat/CustomGptModelFields.tsx`, `src/chat/CustomGptToolsField.tsx`, `src/chat/CustomGptKnowledgeField.tsx`, `src/chat/CustomGptAppearanceField.tsx` | Einzelne Felder, von beiden Editoren genutzt |
| `src/chat/CustomGptShareDialog.tsx`, `src/chat/CustomGptShareHandler.tsx` | Teilen-Dialog und Vorschau beim Öffnen |
| `src/chat/ModelSelector.tsx`, `src/chat/MessageHeader.tsx`, `src/chat/DocumentsMenu.tsx` | Anzeige und Bearbeitung im Chat |

Die Unit-Tests liegen jeweils im benachbarten `__tests__`-Ordner,
insbesondere `customGptSettings.test.ts`, `customGptTransfer.test.ts` und
`service/__tests__/createResponse.test.ts` (Requests mit und ohne GPT).
