import type {
  Chat,
  CustomGpt,
  Messages,
  OpenAIOptions,
  Options,
} from "../context/types";
import { FILE_SEARCH_TOOL_PREFIX } from "./fileSearch";
import { getModelOptions } from "./options";
import { isMcpAuthorizationIncomplete } from "../hooks/useMcpAuth";

export type CustomGptWarning =
  | { type: "model_unavailable"; model: string }
  | { type: "tool_missing"; tool: string }
  | { type: "mcp_login_required"; tool: string };

export type ResolvedCustomGptRequest = {
  options: Options;
  messages: Messages;
  customGpt?: CustomGpt;
  warnings: CustomGptWarning[];
};

export function findCustomGptForChat(
  options: Options,
  chat: Chat,
): CustomGpt | undefined {
  const customGpts = Array.isArray(options.general.customGpts)
    ? options.general.customGpts
    : [];
  return customGpts.find((customGpt) => customGpt.id === chat.app);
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

/**
 * The GPT's tools replace the global selection. Tools that no longer exist or
 * still need an MCP login are skipped. Activated document collections stay
 * enabled until GPTs can manage their own knowledge base.
 */
function applyCustomGptTools(
  openai: OpenAIOptions,
  gptTools: string[],
  warnings: CustomGptWarning[],
): Set<string> {
  const usableTools = gptTools.filter((key) => {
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
  const documentTools = [...(openai.toolsEnabled ?? [])].filter((key) =>
    key.startsWith(FILE_SEARCH_TOOL_PREFIX),
  );
  return new Set([...usableTools, ...documentTools]);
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
  const { model, reasoningEffort, tools } = customGpt;
  if (!model && !reasoningEffort && !tools) {
    return options;
  }
  return {
    ...options,
    openai: {
      ...options.openai,
      model: resolveCustomGptModel(options, model, warnings),
      reasoningEffort: reasoningEffort || options.openai.reasoningEffort,
      toolsEnabled: tools
        ? applyCustomGptTools(options.openai, tools, warnings)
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
    return { options, messages: chat.messages, warnings: [] };
  }
  const warnings: CustomGptWarning[] = [];
  return {
    options: applyCustomGptOptions(options, customGpt, warnings),
    messages: applyCustomGptPrompt(chat.messages, customGpt),
    customGpt,
    warnings,
  };
}
