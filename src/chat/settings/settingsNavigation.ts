export type SettingsSection =
  | "general"
  | "connection"
  | "privacy"
  | "gpts"
  | "attachments"
  | "backup";

export type SettingsPage =
  | { kind: "home" }
  | { kind: "section"; section: SettingsSection }
  | { kind: "gpt"; gptId: string }
  | { kind: "skill"; skillId: string }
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
  return stack.at(-1) ?? HOME;
}

/** Bereich, zu dem die sichtbare Seite gehört (für die Markierung in der Sidebar). */
export function activeSection(
  stack: SettingsStack,
): SettingsSection | undefined {
  // findLast sucht von oben (Ende des Stapels) nach unten.
  return stack.findLast((page) => page.kind === "section")?.section;
}

/** GPT, das gerade bearbeitet wird. */
export function activeGptId(stack: SettingsStack): string | undefined {
  return stack.findLast((page) => page.kind === "gpt")?.gptId;
}

/** Skill, welcher gerade bearbeitet wird. */
export function activeSkillId(stack: SettingsStack): string | undefined {
  return stack.findLast((page) => page.kind === "skill")?.skillId;
}