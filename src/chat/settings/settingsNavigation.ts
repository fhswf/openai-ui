export type SettingsSection =
  | "general"
  | "connection"
  | "privacy"
  | "gpts"
  | "attachments"
  | "backup";

/** Reihenfolge in der Sidebar und auf der mobilen Startseite. */
export const settingsSections: SettingsSection[] = [
  "general",
  "connection",
  "privacy",
  "gpts",
  "attachments",
  "backup",
];

/** Felder eines GPTs, die mobil eine eigene Unterseite bekommen. */
export type GptField =
  | "prompt"
  | "model"
  | "reasoning"
  | "tools"
  | "knowledge"
  | "sharePurpose"
  | "shareTitle"
  | "appearance";

export type SettingsPage =
  | { kind: "home" }
  | { kind: "section"; section: SettingsSection }
  | { kind: "gpt"; gptId: string }
  | { kind: "gptField"; gptId: string; field: GptField }
  | { kind: "passkeys" };

/** Unterste Seite ist immer "home", oberste ist die sichtbare. */
export type SettingsStack = SettingsPage[];

const HOME: SettingsPage = { kind: "home" };

/** Stapel beim Öffnen der Einstellungen: nur die Startseite oder direkt ein Bereich. */
export function createSettingsStack(section?: SettingsSection): SettingsStack {
  return section ? [HOME, { kind: "section", section }] : [HOME];
}

export function pushPage(stack: SettingsStack, page: SettingsPage): SettingsStack {
  return [...stack, page];
}

/** Eine Seite zurück. Die Startseite bleibt immer liegen. */
export function popPage(stack: SettingsStack): SettingsStack {
  return stack.length > 1 ? stack.slice(0, -1) : stack;
}

export function currentPage(stack: SettingsStack): SettingsPage {
  return stack[stack.length - 1] ?? HOME;
}

/** Sucht von oben nach unten die erste Seite, für die `pick` einen Wert liefert. */
function findFromTop<T>(
  stack: SettingsStack,
  pick: (page: SettingsPage) => T | undefined,
): T | undefined {
  for (let index = stack.length - 1; index >= 0; index--) {
    const value = pick(stack[index]);
    if (value !== undefined) return value;
  }
  return undefined;
}

/** Bereich, zu dem die sichtbare Seite gehört (für die Markierung in der Sidebar). */
export function activeSection(stack: SettingsStack): SettingsSection | undefined {
  return findFromTop(stack, (page) =>
    page.kind === "section" ? page.section : undefined,
  );
}

/** GPT, das gerade bearbeitet wird – auch wenn mobil eine Feld-Unterseite offen ist. */
export function activeGptId(stack: SettingsStack): string | undefined {
  return findFromTop(stack, (page) =>
    page.kind === "gpt" || page.kind === "gptField" ? page.gptId : undefined,
  );
}
