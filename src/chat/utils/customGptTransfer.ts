import type { CustomGpt } from "../context/types";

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
export type CustomGptKnowledgeHint = {
  collectionNames: string[];
  knowledgeOnly: boolean;
};

export type CustomGptExport = {
  format: typeof CUSTOM_GPT_EXPORT_FORMAT;
  version: number;
  exportedAt: string;
  gpt: CustomGptExportFields;
  knowledge?: CustomGptKnowledgeHint;
};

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
