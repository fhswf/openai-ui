import type { PrivacyStatus } from "./privacy/privacyState";
import type { SettingsSection } from "./settingsNavigation";

/** Ein Teil der Zusammenfassung: übersetzt (key) oder schon fertiger Text. */
export type SummaryPart =
  | { key: string; values?: Record<string, string | number> }
  | { text: string };

export interface SettingsSummaryInput {
  theme: string;
  /** Anzeigename der Sprache, z. B. „Deutsch“ (ist schon in der Sprache selbst). */
  languageLabel?: string;
  baseUrl: string;
  defaultBaseUrl: string;
  privacyStatus: PrivacyStatus;
  gptCount: number;
  attachmentCount: number;
}

const themes = new Set(["light", "dark", "auto"]);

/**
 * Kurze Werte rechts in der mobilen Startliste, z. B. „Hell · Deutsch“ oder „Entsperrt“.
 * Ein Bereich ohne Eintrag zeigt nichts. Rein und ohne i18n, damit testbar.
 */
export function settingsSummaries(
  input: SettingsSummaryInput,
): Map<SettingsSection, SummaryPart[]> {
  const general: SummaryPart[] = [];
  if (themes.has(input.theme)) {
    general.push({ key: `settings_theme_${input.theme}` });
  }
  if (input.languageLabel) general.push({ text: input.languageLabel });

  // Ein leeres Feld nutzt ebenfalls den Standard-Endpunkt.
  const baseUrl = input.baseUrl.trim();
  const customEndpoint = baseUrl !== "" && baseUrl !== input.defaultBaseUrl;

  const count = (n: number): SummaryPart[] =>
    n > 0 ? [{ text: String(n) }] : [];

  return new Map<SettingsSection, SummaryPart[]>([
    ["general", general],
    [
      "connection",
      [
        {
          key: customEndpoint
            ? "settings_summary_custom_endpoint"
            : "settings_summary_default_endpoint",
        },
      ],
    ],
    ["privacy", [{ key: `settings_summary_privacy_${input.privacyStatus}` }]],
    ["gpts", count(input.gptCount)],
    ["attachments", count(input.attachmentCount)],
  ]);
}
