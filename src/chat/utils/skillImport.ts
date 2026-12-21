import type { Skill } from "../context/types";
import { parseSkillMd, type SkillContent } from "./skillMd";
import {
  SKILL_DESCRIPTION_MAX_LENGTH,
  SKILL_LIBRARY_MAX_BYTES,
  SKILL_MAX_BYTES,
  skillLibrarySize,
  skillSize,
  uniqueSkillName,
} from "./skills";

export type SkillImportErrorCode =
  "empty" | "too_large" | "description_too_long" | "library_full";

export class SkillImportError extends Error {
  constructor(readonly code: SkillImportErrorCode) {
    super(`Skill import failed: ${code}`);
    this.name = "SkillImportError";
  }
}

/** Many skills are all called "SKILL.md", which says nothing about them. */
function nameFromFile(fileName: string): string {
  const name = fileName.replace(/\.[^.]*$/, "");
  return name.toLowerCase() === "skill" ? "" : name;
}

/**
 * Checks a skill that was not written in the editor. A missing description is
 * allowed and can be added later; a taken name gets a number.
 */
export function prepareNewSkill(
  content: SkillContent,
  library: Skill[],
  defaultName: string,
): SkillContent {
  if (!content.instructions) throw new SkillImportError("empty");
  if (content.description.length > SKILL_DESCRIPTION_MAX_LENGTH) {
    throw new SkillImportError("description_too_long");
  }
  const skill = {
    ...content,
    name: uniqueSkillName(
      content.name || defaultName,
      library.map((item) => item.name),
    ),
  };
  const size = skillSize(skill);
  if (size > SKILL_MAX_BYTES) throw new SkillImportError("too_large");
  if (skillLibrarySize(library) + size > SKILL_LIBRARY_MAX_BYTES) {
    throw new SkillImportError("library_full");
  }
  return skill;
}

/** Reads a SKILL.md file for the library. */
export function readSkillFile(
  fileName: string,
  text: string,
  library: Skill[],
  defaultName: string,
): SkillContent {
  const content = parseSkillMd(text, nameFromFile(fileName) || defaultName);
  return prepareNewSkill(content, library, defaultName);
}
