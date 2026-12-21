/**
 * Tools the model can call but the browser executes. The model only sees the
 * function definition; `EventProcessor` runs the call and sends the output
 * back to continue the response.
 */
import { t } from "i18next";
import type {
  FunctionTool,
  ResponseFunctionToolCall,
  Tool,
} from "openai/resources/responses/responses.mjs";
import { toaster } from "../../components/ui/toaster";
import type { Options, Skill } from "../context/types";
import {
  createClientFileSearchTool,
  searchDocuments,
} from "../utils/fileSearch";
import type { SkillCall } from "../utils/skills";

export interface ClientToolResult {
  /** Sent to the model as the result of its call. */
  output: string;
  /** Entry for `message.toolsUsed`; left out when there is nothing to show. */
  toolCall?: { id: string; type: string };
}

export interface ClientTool {
  /** Function schema sent to the model. */
  definition: FunctionTool;
  /** Translation key of the status shown while the tool is running. */
  activity: string;
  /**
   * Executes one call. Problems the model can react to (e.g. invalid
   * arguments) are returned as output instead of being thrown.
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars, no-unused-vars
  run: (call: ResponseFunctionToolCall) => Promise<ClientToolResult>;
}

/** Avoids shadowing another function tool with the same name. */
export function uniqueClientToolName(baseName: string, tools: Tool[]): string {
  const names = new Set<string>();
  for (const tool of tools) {
    if (tool?.type === "function") names.add(tool.name);
  }
  let name = baseName;
  let suffix = 2;
  while (names.has(name)) {
    name = `${baseName}_${suffix++}`;
  }
  return name;
}

/** Reads the search query; throws when the model sent no usable one. */
function parseSearchQuery(call: ResponseFunctionToolCall): string {
  const args = JSON.parse(call.arguments || "{}") as { query?: unknown } | null;
  if (typeof args?.query !== "string" || !args.query.trim()) {
    throw new Error("The search query must be a non-empty string.");
  }
  return args.query.trim();
}

/** Searches the enabled document collections. */
export function createFileSearchClientTool(
  options: Options,
  vectorStoreIds: string[],
  name: string,
): ClientTool {
  return {
    definition: createClientFileSearchTool(name),
    activity: "file_search",
    run: async (call) => {
      let query: string;
      try {
        query = parseSearchQuery(call);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const failedCall = {
          id: `fs_local_${call.call_id}`,
          type: "file_search_call",
          status: "failed",
          queries: [""],
          results: [],
        };
        return {
          output: JSON.stringify({ error: message }),
          toolCall: failedCall,
        };
      }

      const { output, toolCall, failedStoreIds } = await searchDocuments(
        options,
        vectorStoreIds,
        query,
        call.call_id,
      );
      if (failedStoreIds.length > 0) {
        toaster.create({
          title: t("file_search_failed"),
          description: t("file_search_failed_description"),
          duration: 5000,
          type: "warning",
        });
      }
      return { output, toolCall };
    },
  };
}

function parseSkillName(call: ResponseFunctionToolCall): string {
  try {
    const args = JSON.parse(call.arguments || "{}") as {
      name?: unknown;
    } | null;
    return typeof args?.name === "string" ? args.name : "";
  } catch {
    return "";
  }
}

/** Gives the model the instructions of a skill when it asks for them. */
export function createSkillClientTool(
  skills: Skill[],
  name: string,
): ClientTool {
  const skillNames = skills.map((skill) => skill.name);
  // The tool is created per request, so this covers one answer.
  const deliveredIds = new Set<string>();

  return {
    definition: {
      type: "function",
      name,
      description:
        "Loads the full instructions of one of your skills. Call this before " +
        "answering when a skill fits the user's request.",
      strict: true,
      parameters: {
        type: "object",
        properties: {
          name: {
            type: "string",
            enum: skillNames,
            description: "Name of the skill to load.",
          },
        },
        required: ["name"],
        additionalProperties: false,
      },
    },
    activity: "load_skill",
    run: (call) => {
      const requestedName = parseSkillName(call);
      const skill = skills.find((item) => item.name === requestedName);
      const toolCall: SkillCall = {
        id: `skill_local_${call.call_id}`,
        type: "skill_call",
        status: skill ? "completed" : "failed",
        name: requestedName,
        skill_id: skill?.id,
      };
      if (!skill) {
        const error = `Unknown skill. Available skills: ${skillNames.join(", ")}`;
        return Promise.resolve({ output: JSON.stringify({ error }), toolCall });
      }
      if (deliveredIds.has(skill.id)) {
        return Promise.resolve({
          output: "This skill is already loaded. Follow its instructions.",
        });
      }
      deliveredIds.add(skill.id);
      return Promise.resolve({ output: skill.instructions, toolCall });
    },
  };
}
