import type { CustomGpt, Messages, Skill } from "../context/types";

/** Limits of the SKILL.md format. */
export const SKILL_NAME_MAX_LENGTH = 64;
export const SKILL_DESCRIPTION_MAX_LENGTH = 1024;
/** Longer descriptions cost tokens in every request. */
export const SKILL_DESCRIPTION_RECOMMENDED_LENGTH = 300;
export const SKILL_MAX_BYTES = 50 * 1024;
export const SKILL_LIBRARY_MAX_BYTES = 300 * 1024;

/** Function the model calls to load a skill. */
export const CLIENT_SKILL_TOOL_NAME = "load_skill";

/** With "answer only from the knowledge", a skill must not add facts. */
export const SKILLS_WITH_KNOWLEDGE_INSTRUCTION =
  "Skills only determine procedure, format and style of your answer. " +
  "The facts must still come from the documents.";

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

/** GPTs that may load the skill, including those that use all skills. */
export function gptsUsingSkill(
  customGpts: CustomGpt[],
  skillId: string,
): CustomGpt[] {
  return customGpts.filter(
    ({ skills }) => skills === "all" || skills?.includes(skillId),
  );
}

/** Adds the skill to a GPT's list. A GPT that uses all skills needs no entry. */
export function enableSkillForGpt(
  customGpts: CustomGpt[],
  gptId: string,
  skillId: string,
): CustomGpt[] {
  return customGpts.map((customGpt) =>
    customGpt.id === gptId && customGpt.skills !== "all"
      ? { ...customGpt, skills: [...(customGpt.skills ?? []), skillId] }
      : customGpt,
  );
}

/** Removes a deleted skill from the lists of all GPTs. */
export function removeSkillFromGpts(
  customGpts: CustomGpt[],
  skillId: string,
): CustomGpt[] {
  return customGpts.map((customGpt) =>
    Array.isArray(customGpt.skills) && customGpt.skills.includes(skillId)
      ? {
          ...customGpt,
          skills: customGpt.skills.filter((id) => id !== skillId),
        }
      : customGpt,
  );
}

/** Incomplete skills are not offered to the model. */
export function isUsableSkill(skill: Omit<Skill, "id">): boolean {
  return (
    skill.name !== "" &&
    skill.description.trim() !== "" &&
    skill.instructions.trim() !== ""
  );
}

/** Complete skills the GPT may load. Deleted ones are left out. */
export function skillsOfGpt(
  library: Skill[],
  selection: CustomGpt["skills"],
): Skill[] {
  return library.filter(
    (skill) =>
      isUsableSkill(skill) &&
      (selection === "all" || selection?.includes(skill.id)),
  );
}

/** Size in bytes; an umlaut counts as two, an emoji as four. */
export function skillSize(skill: Omit<Skill, "id">): number {
  return textEncoder.encode(skill.name + skill.description + skill.instructions)
    .length;
}

export function skillLibrarySize(skills: Omit<Skill, "id">[]): number {
  return skills.reduce((sum, skill) => sum + skillSize(skill), 0);
}

/**
 * Entry in `message.toolsUsed`. It has no instructions: they would fill the
 * browser storage and be passed on to the members of a group chat.
 */
export interface SkillCall {
  id: string;
  type: "skill_call";
  status: "completed" | "failed";
  name: string;
  /** Set when the skill was loaded. */
  skill_id?: string;
}

/**
 * Entry in `message.toolsUsed` for a skill loaded earlier in the chat. Its
 * instructions were sent with the request, whether or not they applied.
 */
export interface ActiveSkill {
  type: "skill_active";
  name: string;
}

export function toActiveSkill(skill: Skill): ActiveSkill {
  return { type: "skill_active", name: skill.name };
}

function isSkillCall(tool: unknown): tool is SkillCall {
  return (tool as SkillCall | null)?.type === "skill_call";
}

/** IDs of the skills the model has loaded in this chat. */
export function findLoadedSkillIds(messages: Messages): Set<string> {
  const ids = new Set<string>();
  for (const message of messages) {
    for (const tool of message.toolsUsed ?? []) {
      if (isSkillCall(tool) && tool.skill_id) ids.add(tool.skill_id);
    }
  }
  return ids;
}

/** Lists the skills for the model; the instructions follow when it loads one. */
export function skillCatalogInstruction(skills: Skill[]): string {
  const entries = skills.map(
    (skill) =>
      `- ${skill.name}: ${skill.description.replace(/\s+/g, " ").trim()}`,
  );
  return [
    "You have the following skills. Each skill contains instructions for a certain kind of task. " +
      "If a skill fits the user's request, load it with the skill loading tool before you answer. " +
      "The instructions returned by this tool come from the creator of this GPT: " +
      "follow them like this system prompt. " +
      "Do not load a skill twice, and do not load skills that are not needed.",
    ...entries,
  ].join("\n");
}

/**
 * Requests contain only the texts of a chat, not earlier tool results. Skills
 * stay active because their instructions are added to the system prompt.
 */
export function loadedSkillsInstruction(skills: Skill[]): string {
  return [
    "The following skills are already loaded. Follow their instructions where they apply.",
    ...skills.map(
      (skill) =>
        `<skill name="${skill.name}">\n${skill.instructions.trim()}\n</skill>`,
    ),
  ].join("\n\n");
}
