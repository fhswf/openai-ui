import type { CustomGpt } from "../../context/types";

/** Ein Teil der Meta-Zeile: i18n-Schlüssel plus Werte für die Übersetzung. */
export interface GptMetaPart {
  key: string;
  values?: Record<string, string | number>;
}

/**
 * Kurzbeschreibung eines GPTs für die Liste, z. B.
 * „Modell: gpt-5 · 2 Dokumentsammlungen · nur aus dem Wissen“.
 * Gibt Schlüssel statt Text zurück, damit die Funktion ohne i18n testbar bleibt.
 */
export function describeCustomGpt(customGpt: CustomGpt): GptMetaPart[] {
  const parts: GptMetaPart[] = [
    customGpt.model
      ? { key: "settings_gpt_meta_model", values: { model: customGpt.model } }
      : { key: "settings_gpt_meta_default_model" },
  ];

  // undefined heißt: die Auswahl aus dem Chat gilt – dann gibt es nichts zu sagen.
  // Eigene Liste, aber leer: ausdrücklich „keine“ statt „0 …“.
  if (customGpt.tools !== undefined) {
    parts.push(
      customGpt.tools.length === 0
        ? { key: "settings_gpt_meta_no_tools" }
        : {
            key: "settings_gpt_meta_tools",
            values: { count: customGpt.tools.length },
          },
    );
  }

  if (customGpt.knowledgeStoreIds !== undefined) {
    const count = customGpt.knowledgeStoreIds.length;
    parts.push(
      count === 0
        ? { key: "settings_gpt_meta_no_knowledge" }
        : { key: "settings_gpt_meta_knowledge", values: { count } },
    );
    if (count > 0 && customGpt.knowledgeOnly) {
      parts.push({ key: "settings_gpt_meta_knowledge_only" });
    }
  }

  // "all" zuerst prüfen: Auch ein Text hat eine Länge.
  if (customGpt.skills === "all") {
    parts.push({ key: "settings_gpt_meta_all_skills" });
  } else if (customGpt.skills !== undefined) {
    const count = customGpt.skills.length;
    parts.push(
      count === 0
        ? { key: "settings_gpt_meta_no_skills" }
        : { key: "settings_gpt_meta_skills", values: { count } },
    );
  }

  if (customGpt.botStarts) parts.push({ key: "settings_gpt_meta_bot_starts" });

  return parts;
}
