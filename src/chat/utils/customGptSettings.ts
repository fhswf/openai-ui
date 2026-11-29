import type { Chat, CustomGpt, Messages, Options } from "../context/types";
import { FILE_SEARCH_TOOL_PREFIX } from "./fileSearch";

export type ResolvedCustomGptRequest = {
  options: Options;
  messages: Messages;
  customGpt?: CustomGpt;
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
 * The GPT's tools replace the global selection. Activated document
 * collections stay enabled until GPTs can manage their own knowledge base.
 */
function applyCustomGptTools(
  toolsEnabled: Set<string> | undefined,
  gptTools: string[],
): Set<string> {
  const documentTools = [...(toolsEnabled ?? [])].filter((key) =>
    key.startsWith(FILE_SEARCH_TOOL_PREFIX),
  );
  return new Set([...gptTools, ...documentTools]);
}

function applyCustomGptOptions(
  options: Options,
  customGpt: CustomGpt,
): Options {
  const { model, reasoningEffort, tools } = customGpt;
  if (!model && !reasoningEffort && !tools) {
    return options;
  }
  return {
    ...options,
    openai: {
      ...options.openai,
      model: model || options.openai.model,
      reasoningEffort: reasoningEffort || options.openai.reasoningEffort,
      toolsEnabled: tools
        ? applyCustomGptTools(options.openai.toolsEnabled, tools)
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
    return { options, messages: chat.messages };
  }
  return {
    options: applyCustomGptOptions(options, customGpt),
    messages: applyCustomGptPrompt(chat.messages, customGpt),
    customGpt,
  };
}
