import type {
  Chat,
  CustomGpt,
  Messages,
  OpenAIOptions,
  Options,
  Skill,
} from "../context/types";
import { FILE_SEARCH_TOOL_PREFIX, findFileSearchToolKey } from "./fileSearch";
import { getModelOptions } from "./options";
import {
  findLoadedSkillIds,
  isUsableSkill,
  loadedSkillsInstruction,
  skillCatalogInstruction,
  SKILLS_WITH_KNOWLEDGE_INSTRUCTION,
} from "./skills";
import { isMcpAuthorizationIncomplete } from "../hooks/useMcpAuth";

export type CustomGptWarning =
  | { type: "model_unavailable"; model: string }
  | { type: "tool_missing"; tool: string }
  | { type: "mcp_login_required"; tool: string }
  | { type: "knowledge_missing"; storeId: string }
  | { type: "skill_missing"; skillId: string };

export interface ResolvedCustomGptRequest {
  options: Options;
  messages: Messages;
  customGpt?: CustomGpt;
  warnings: CustomGptWarning[];
  /**
   * Skills the model can still load. Skills loaded earlier in the chat are
   * not listed; their instructions are already part of `messages`.
   */
  skills: Skill[];
  /** Skills loaded earlier in the chat that are still active. */
  loadedSkills: Skill[];
}

export function findCustomGptForChat(
  options: Options,
  chat: Chat,
): CustomGpt | undefined {
  const customGpts = Array.isArray(options.general.customGpts)
    ? options.general.customGpts
    : [];
  return customGpts.find((customGpt) => customGpt.id === chat.app);
}

/** Instruction for the model; English because it is not shown to users. */
export const KNOWLEDGE_ONLY_INSTRUCTION =
  "Answer only with information from the documents returned by the document search tool. " +
  "Always search the documents before answering. " +
  "Cite only excerpts whose content you actually used in your answer. " +
  "Never cite a document just to say that it is not relevant. " +
  "If the documents do not contain the answer, say so briefly, do not use general knowledge, " +
  "and do not add any citation.";

/** Adds instructions to the system message (or creates one). */
function appendInstructions(
  messages: Messages,
  instructions: string[],
): Messages {
  if (instructions.length === 0) {
    return messages;
  }
  const systemIndex = messages.findIndex(
    (message) => message.role === "system",
  );
  const systemContent = messages.at(systemIndex)?.content;
  // Only plain text can be extended; otherwise the instructions get their own
  // system message instead of turning structured content into "[object …]".
  if (systemIndex === -1 || typeof systemContent !== "string") {
    return [
      {
        id: "custom-gpt-instructions",
        role: "system",
        content: instructions.join("\n\n"),
      },
      ...messages,
    ];
  }
  const content = [systemContent, ...instructions].join("\n\n");
  return messages.map((message, index) =>
    index === systemIndex ? { ...message, content } : message,
  );
}

function applyCustomGptPrompt(
  messages: Messages,
  customGpt: CustomGpt,
): Messages {
  const currentPrompt = customGpt.systemPrompt.trim();
  if (!currentPrompt) {
    return messages;
  }
  const systemIndex = messages.findIndex(
    (message) => message.role === "system",
  );
  return messages.map((message, index) =>
    index === systemIndex ? { ...message, content: currentPrompt } : message,
  );
}

const isDocumentTool = (key: string) => key.startsWith(FILE_SEARCH_TOOL_PREFIX);

/**
 * Regular tools (everything except document collections). The GPT's list
 * replaces the global selection; tools that no longer exist or still need an
 * MCP login are skipped.
 */
function resolveRegularTools(
  openai: OpenAIOptions,
  gptTools: string[] | undefined,
  warnings: CustomGptWarning[],
): string[] {
  if (!gptTools) {
    return [...openai.toolsEnabled].filter((key) => !isDocumentTool(key));
  }
  return gptTools.filter((key) => {
    if (!(openai.tools instanceof Map) || !openai.tools.has(key)) {
      warnings.push({ type: "tool_missing", tool: key });
      return false;
    }
    if (isMcpAuthorizationIncomplete(openai.mcpAuthConfigs?.get(key))) {
      warnings.push({ type: "mcp_login_required", tool: key });
      return false;
    }
    return true;
  });
}

/**
 * Document collections. The GPT's collections replace the global selection;
 * collections without a registry entry were deleted and are skipped.
 */
function resolveDocumentTools(
  openai: OpenAIOptions,
  knowledgeStoreIds: string[] | undefined,
  warnings: CustomGptWarning[],
): string[] {
  if (!knowledgeStoreIds) {
    return [...openai.toolsEnabled].filter(isDocumentTool);
  }
  const tools = openai.tools instanceof Map ? openai.tools : new Map();
  return knowledgeStoreIds.flatMap((storeId) => {
    const key = findFileSearchToolKey(tools, storeId);
    if (!key) {
      warnings.push({ type: "knowledge_missing", storeId });
      return [];
    }
    return [key];
  });
}

/**
 * Skills the GPT may load. Deleted ones are skipped with a note, incomplete
 * ones silently: the settings already mark them.
 */
function resolveSkills(
  library: Skill[],
  selection: CustomGpt["skills"],
  warnings: CustomGptWarning[],
): Skill[] {
  if (!selection) {
    return [];
  }
  if (selection === "all") {
    return library.filter(isUsableSkill);
  }
  return selection.flatMap((skillId) => {
    const skill = library.find((item) => item.id === skillId);
    if (!skill) {
      warnings.push({ type: "skill_missing", skillId });
      return [];
    }
    return isUsableSkill(skill) ? [skill] : [];
  });
}

function applyCustomGptTools(
  openai: OpenAIOptions,
  customGpt: CustomGpt,
  warnings: CustomGptWarning[],
): Set<string> {
  return new Set([
    ...resolveRegularTools(openai, customGpt.tools, warnings),
    ...resolveDocumentTools(openai, customGpt.knowledgeStoreIds, warnings),
  ]);
}

function resolveCustomGptModel(
  options: Options,
  model: string | undefined,
  warnings: CustomGptWarning[],
): string {
  const globalModel = options.openai.model;
  if (!model) {
    return globalModel;
  }
  const availableModels = getModelOptions({
    aiHubModels: options.openai.aiHubModels,
    model: globalModel,
  }).map((option) => option.value);
  if (availableModels.includes(model)) {
    return model;
  }
  warnings.push({ type: "model_unavailable", model });
  return globalModel;
}

function applyCustomGptOptions(
  options: Options,
  customGpt: CustomGpt,
  warnings: CustomGptWarning[],
): Options {
  const { model, reasoningEffort, tools, knowledgeStoreIds } = customGpt;
  if (!model && !reasoningEffort && !tools && !knowledgeStoreIds) {
    return options;
  }
  return {
    ...options,
    openai: {
      ...options.openai,
      model: resolveCustomGptModel(options, model, warnings),
      reasoningEffort: reasoningEffort || options.openai.reasoningEffort,
      toolsEnabled:
        tools !== undefined || knowledgeStoreIds !== undefined
          ? applyCustomGptTools(options.openai, customGpt, warnings)
          : options.openai.toolsEnabled,
    },
  };
}

export function resolveCustomGptRequest(
  options: Options,
  chat: Chat,
): ResolvedCustomGptRequest {
  const customGpt = findCustomGptForChat(options, chat);
  if (!customGpt) {
    return {
      options,
      messages: chat.messages,
      warnings: [],
      skills: [],
      loadedSkills: [],
    };
  }
  const warnings: CustomGptWarning[] = [];
  const resolvedOptions = applyCustomGptOptions(options, customGpt, warnings);
  const messages = applyCustomGptPrompt(chat.messages, customGpt);
  // Settings saved before skills existed have no library.
  const library = options.general.skills ?? [];
  const gptSkills = resolveSkills(library, customGpt.skills, warnings);
  const loadedIds = findLoadedSkillIds(chat.messages);
  const loadedSkills = gptSkills.filter((skill) => loadedIds.has(skill.id));
  const skills = gptSkills.filter((skill) => !loadedIds.has(skill.id));
  // Only restrict the answer when the GPT has its own collections and at
  // least one of them can be searched.
  const hasKnowledge =
    customGpt.knowledgeStoreIds !== undefined &&
    [...resolvedOptions.openai.toolsEnabled].some(isDocumentTool);
  const instructions: string[] = [];
  if (skills.length > 0) {
    instructions.push(skillCatalogInstruction(skills));
  }
  if (loadedSkills.length > 0) {
    instructions.push(loadedSkillsInstruction(loadedSkills));
  }
  if (customGpt.knowledgeOnly && hasKnowledge) {
    if (gptSkills.length > 0) {
      instructions.push(SKILLS_WITH_KNOWLEDGE_INSTRUCTION);
    }
    instructions.push(KNOWLEDGE_ONLY_INSTRUCTION);
  }
  return {
    options: resolvedOptions,
    messages: appendInstructions(messages, instructions),
    customGpt,
    warnings,
    skills,
    loadedSkills,
  };
}
