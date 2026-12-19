import type { Skill } from "../context/types";

/** Limits of the SKILL.md format. */
export const SKILL_NAME_MAX_LENGTH = 64;
export const SKILL_DESCRIPTION_MAX_LENGTH = 1024;
/** Longer descriptions cost tokens in every request. */
export const SKILL_DESCRIPTION_RECOMMENDED_LENGTH = 300;
export const SKILL_MAX_BYTES = 50 * 1024;
export const SKILL_LIBRARY_MAX_BYTES = 300 * 1024;

const textEncoder = new TextEncoder();

/**
 * Converts text to kebab-case while typing. A trailing hyphen is kept,
 * otherwise nobody could type a second word.
 */
export function toSkillNameInput(text: string): string {
  return (
    text
      // File names from macOS store "ü" as "u" plus dots; join them first.
      .normalize("NFC")
      .toLowerCase()
      .replaceAll("ä", "ae")
      .replaceAll("ö", "oe")
      .replaceAll("ü", "ue")
      .replaceAll("ß", "ss")
      // Split the remaining accents off their letters and drop them: é → e.
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-/, "")
      .slice(0, SKILL_NAME_MAX_LENGTH)
  );
}

/** The name as it is saved. Empty when the text has no usable character. */
export function normalizeSkillName(text: string): string {
  return toSkillNameInput(text).replace(/-$/, "");
}

/** Adds "-2", "-3" … when the name is already taken. */
export function uniqueSkillName(name: string, takenNames: string[]): string {
  let candidate = name;
  let number = 2;
  while (takenNames.includes(candidate)) {
    const suffix = `-${number}`;
    // Shorten the name, not the suffix, so the result stays within the limit.
    const base = name
      .slice(0, SKILL_NAME_MAX_LENGTH - suffix.length)
      .replace(/-$/, "");
    candidate = base + suffix;
    number += 1;
  }
  return candidate;
}

/** Incomplete skills are not offered to the model. */
export function isUsableSkill(skill: Skill): boolean {
  return (
    skill.name !== "" &&
    skill.description.trim() !== "" &&
    skill.instructions.trim() !== ""
  );
}

/** Size in bytes; an umlaut counts as two, an emoji as four. */
export function skillSize(skill: Skill): number {
  return textEncoder.encode(skill.name + skill.description + skill.instructions)
    .length;
}

export function skillLibrarySize(skills: Skill[]): number {
  return skills.reduce((sum, skill) => sum + skillSize(skill), 0);
}
