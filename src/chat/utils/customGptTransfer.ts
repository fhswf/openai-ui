import type { CustomGpt } from "../context/types";
import { CUSTOM_GPT_NAME_MAX_LENGTH } from "./customGpts";
import { reasoningEfforts } from "./options";

export const CUSTOM_GPT_EXPORT_FORMAT = "kimpuls-custom-gpt";
export const CUSTOM_GPT_EXPORT_VERSION = 1;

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
}

export function serializeCustomGpt(
  customGpt: CustomGpt,
  collectionNames: string[],
  now: Date,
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

  return {
    format: CUSTOM_GPT_EXPORT_FORMAT,
    version: CUSTOM_GPT_EXPORT_VERSION,
    exportedAt: now.toISOString(),
    gpt,
    knowledge,
  };
}

export type CustomGptImportErrorCode =
  "invalid_json" | "wrong_format" | "unsupported_version" | "invalid_gpt";

export class CustomGptImportError extends Error {
  constructor(public readonly code: CustomGptImportErrorCode) {
    super(`Custom GPT import failed: ${code}`);
    this.name = "CustomGptImportError";
  }
}

export interface CustomGptImport {
  gpt: CustomGpt;
  knowledge?: CustomGptKnowledgeHint;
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
