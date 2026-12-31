import type { CustomGpt, Skill } from "../context/types";
import { CUSTOM_GPT_NAME_MAX_LENGTH } from "./customGpts";
import { reasoningEfforts } from "./options";
import type { SkillContent } from "./skillMd";
import {
  isUsableSkill,
  normalizeSkillName,
  SKILL_DESCRIPTION_MAX_LENGTH,
  SKILL_LIBRARY_MAX_BYTES,
  SKILL_MAX_BYTES,
  skillLibrarySize,
  skillSize,
  skillsOfGpt,
  uniqueSkillName,
} from "./skills";

export const CUSTOM_GPT_EXPORT_FORMAT = "kimpuls-custom-gpt";
/** Newest version this app can read. */
export const CUSTOM_GPT_EXPORT_VERSION = 2;
/** GPTs without skills keep version 1, so older apps can still import them. */
const VERSION_WITHOUT_SKILLS = 1;

/** Settings that are shared. Internal fields like id or favorite are left out. */
export type CustomGptExportFields = Pick<
  CustomGpt,
  | "name"
  | "systemPrompt"
  | "sharePurpose"
  | "shareTitle"
  | "botStarts"
  | "model"
  | "reasoningEffort"
  | "tools"
  | "icon"
  | "color"
>;

/** Document collections are only passed on as names, never as IDs. */
export interface CustomGptKnowledgeHint {
  collectionNames: string[];
  knowledgeOnly: boolean;
}

export interface CustomGptExport {
  format: typeof CUSTOM_GPT_EXPORT_FORMAT;
  version: number;
  exportedAt: string;
  gpt: CustomGptExportFields;
  knowledge?: CustomGptKnowledgeHint;
  /** Contents of the skills, because their IDs only exist for the sender. */
  skills?: SkillContent[];
}

export function serializeCustomGpt(
  customGpt: CustomGpt,
  collectionNames: string[],
  now: Date,
  skillLibrary: Skill[] = [],
): CustomGptExport {
  const gpt: CustomGptExportFields = {
    name: customGpt.name,
    systemPrompt: customGpt.systemPrompt,
    sharePurpose: customGpt.sharePurpose,
    shareTitle: customGpt.shareTitle,
    botStarts: customGpt.botStarts,
    model: customGpt.model,
    reasoningEffort: customGpt.reasoningEffort,
    tools: customGpt.tools,
    icon: customGpt.icon,
    color: customGpt.color,
  };

  let knowledge: CustomGptKnowledgeHint | undefined;
  if (customGpt.knowledgeStoreIds === undefined) {
    knowledge = undefined;
  } else {
    knowledge = {
      collectionNames: collectionNames,
      knowledgeOnly: customGpt.knowledgeOnly ?? false,
    };
  }

  const skills = skillsOfGpt(skillLibrary, customGpt.skills).map(
    ({ name, description, instructions }) => ({
      name,
      description,
      instructions,
    }),
  );

  return {
    format: CUSTOM_GPT_EXPORT_FORMAT,
    version:
      skills.length > 0 ? CUSTOM_GPT_EXPORT_VERSION : VERSION_WITHOUT_SKILLS,
    exportedAt: now.toISOString(),
    gpt,
    knowledge,
    ...(skills.length > 0 && { skills }),
  };
}

export type CustomGptImportErrorCode =
  | "invalid_json"
  | "wrong_format"
  | "unsupported_version"
  | "invalid_gpt"
  | "invalid_skills"
  | "skill_library_full";

export class CustomGptImportError extends Error {
  constructor(public readonly code: CustomGptImportErrorCode) {
    super(`Custom GPT import failed: ${code}`);
    this.name = "CustomGptImportError";
  }
}

export interface CustomGptImport {
  gpt: CustomGpt;
  knowledge?: CustomGptKnowledgeHint;
  /** Not in the library yet; see `mergeImportedSkills`. */
  skills: SkillContent[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const optionalString = (value: unknown) =>
  typeof value === "string" ? value : undefined;

const optionalBoolean = (value: unknown) =>
  typeof value === "boolean" ? value : undefined;

const optionalStringList = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : undefined;

/**
 * Takes only the exported fields (like the export's whitelist): favorite,
 * collection IDs and knowledgeOnly belong to the sender and are never taken over.
 */
function readGptFields(
  source: Record<string, unknown>,
  newId: string,
): CustomGpt {
  if (
    typeof source.name !== "string" ||
    typeof source.systemPrompt !== "string"
  ) {
    throw new CustomGptImportError("invalid_gpt");
  }
  return {
    id: newId,
    name: source.name.slice(0, CUSTOM_GPT_NAME_MAX_LENGTH),
    systemPrompt: source.systemPrompt,
    sharePurpose: optionalString(source.sharePurpose),
    shareTitle: optionalString(source.shareTitle),
    botStarts: optionalBoolean(source.botStarts),
    model: optionalString(source.model),
    reasoningEffort: reasoningEfforts.find(
      (effort) => effort === source.reasoningEffort,
    ),
    tools: optionalStringList(source.tools),
    icon: optionalString(source.icon),
    color: optionalString(source.color),
  };
}

function readKnowledgeHint(value: unknown): CustomGptKnowledgeHint | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  return {
    collectionNames: optionalStringList(value.collectionNames) ?? [],
    knowledgeOnly: optionalBoolean(value.knowledgeOnly) ?? false,
  };
}

function readSkill(value: unknown): SkillContent {
  if (
    !isRecord(value) ||
    typeof value.name !== "string" ||
    typeof value.description !== "string" ||
    typeof value.instructions !== "string"
  ) {
    throw new CustomGptImportError("invalid_skills");
  }
  const skill = {
    name: normalizeSkillName(value.name),
    description: value.description,
    instructions: value.instructions,
  };
  if (
    !isUsableSkill(skill) ||
    skill.description.length > SKILL_DESCRIPTION_MAX_LENGTH ||
    skillSize(skill) > SKILL_MAX_BYTES
  ) {
    throw new CustomGptImportError("invalid_skills");
  }
  return skill;
}

/** Skipping a broken skill would silently change how the GPT works. */
function readSkills(value: unknown): SkillContent[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new CustomGptImportError("invalid_skills");
  const skills = value.map(readSkill);
  if (skillLibrarySize(skills) > SKILL_LIBRARY_MAX_BYTES) {
    throw new CustomGptImportError("invalid_skills");
  }
  return skills;
}

/**
 * Adds imported skills to the library. A skill with the same content is reused;
 * other skills are never overwritten, the new one gets a number instead.
 */
export function mergeImportedSkills(
  library: Skill[],
  imported: SkillContent[],
  createId: () => string,
): { library: Skill[]; skillIds: string[] } {
  const nextLibrary = [...library];
  const skillIds = new Set<string>();
  for (const content of imported) {
    let skill = nextLibrary.find((item) => isSameSkill(item, content));
    if (!skill) {
      const takenNames = nextLibrary.map((item) => item.name);
      skill = {
        ...content,
        id: createId(),
        name: uniqueSkillName(content.name, takenNames),
      };
      nextLibrary.push(skill);
    }
    skillIds.add(skill.id);
  }
  if (
    nextLibrary.length > library.length &&
    skillLibrarySize(nextLibrary) > SKILL_LIBRARY_MAX_BYTES
  ) {
    throw new CustomGptImportError("skill_library_full");
  }
  return { library: nextLibrary, skillIds: [...skillIds] };
}

/** Also finds a copy that got a number in an earlier import, e.g. "apa-2". */
function isSameSkill(skill: Skill, content: SkillContent): boolean {
  return (
    skill.name.replace(/-\d+$/, "") === content.name.replace(/-\d+$/, "") &&
    skill.description === content.description &&
    skill.instructions === content.instructions
  );
}

/** Reads an exported GPT file. Every value is checked, nothing is trusted. */
export function parseCustomGptImport(
  text: string,
  newId: string,
): CustomGptImport {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new CustomGptImportError("invalid_json");
  }
  if (!isRecord(data) || data.format !== CUSTOM_GPT_EXPORT_FORMAT) {
    throw new CustomGptImportError("wrong_format");
  }
  // Files from a newer app version may contain settings we do not understand.
  if (
    typeof data.version !== "number" ||
    data.version > CUSTOM_GPT_EXPORT_VERSION
  ) {
    throw new CustomGptImportError("unsupported_version");
  }
  if (!isRecord(data.gpt)) {
    throw new CustomGptImportError("invalid_gpt");
  }
  return {
    gpt: readGptFields(data.gpt, newId),
    knowledge: readKnowledgeHint(data.knowledge),
    skills: readSkills(data.skills),
  };
}

/** File name for an exported GPT, e.g. "mathe-tutor.kimpuls-gpt.json". */
export function customGptExportFileName(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "custom-gpt"}.kimpuls-gpt.json`;
}
