/** Lets the model write a skill from a short description of the user. */
import type { FunctionTool } from "openai/resources/responses/responses.mjs";
import type { Options } from "../context/types";
import { supportsReasoningEffort } from "../utils/options";
import type { SkillContent } from "../utils/skillMd";
import {
  isUsableSkill,
  normalizeSkillName,
  SKILL_DESCRIPTION_RECOMMENDED_LENGTH,
} from "../utils/skills";
import { createClient } from "./openai";

const SAVE_SKILL_TOOL_NAME = "save_skill";

const GENERATE_SKILL_INSTRUCTION = [
  "You write skills for AI assistants. A skill contains reusable instructions for one kind of task. " +
    "The assistant always sees the name and description of a skill, and loads its instructions only when it needs them.",
  "Write one skill for the user's request and pass it to the function. Do not ask questions.",
  "- name: short, lowercase letters, digits and hyphens only.",
  "- description: says when the skill is needed, not what it is. " +
    `At most ${SKILL_DESCRIPTION_RECOMMENDED_LENGTH} characters.`,
  "- instructions: concrete steps, rules and, where useful, short examples in Markdown, addressed to the assistant. " +
    "Do not invent facts about the user or their organization.",
  "Write name, description and instructions in the language of the user's request.",
].join("\n");

const SAVE_SKILL_TOOL: FunctionTool = {
  type: "function",
  name: SAVE_SKILL_TOOL_NAME,
  description: "Saves the finished skill.",
  strict: true,
  parameters: {
    type: "object",
    properties: {
      name: { type: "string" },
      description: { type: "string" },
      instructions: { type: "string" },
    },
    required: ["name", "description", "instructions"],
    additionalProperties: false,
  },
};

const text = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

/** Throws when the arguments are cut off or a field is empty. */
function readSkill(args: string): SkillContent {
  const data = JSON.parse(args) as Partial<Record<string, unknown>> | null;
  const skill = {
    name: normalizeSkillName(text(data?.name)),
    description: text(data?.description),
    instructions: text(data?.instructions),
  };
  if (!isUsableSkill(skill)) throw new Error("The model sent an empty skill.");
  return skill;
}

/**
 * Sends only the request text, no chat. The result still has to pass
 * `prepareNewSkill` before it is added to the library.
 */
export async function generateSkill(
  options: Options,
  request: string,
  signal: AbortSignal,
): Promise<SkillContent> {
  const { model, reasoningEffort } = options.openai;
  const stream = await createClient(options).responses.create(
    {
      model,
      input: [
        { role: "system", content: GENERATE_SKILL_INSTRUCTION },
        { role: "user", content: request },
      ],
      tools: [SAVE_SKILL_TOOL],
      // There is only one function, so the model has to call it.
      tool_choice: "required",
      stream: true,
      ...(supportsReasoningEffort(model) && {
        reasoning: { effort: reasoningEffort },
      }),
    },
    { signal },
  );

  let args: string | undefined;
  for await (const event of stream) {
    if (event.type === "error") throw new Error(event.message);
    if (event.type === "response.failed") {
      throw new Error(event.response.error?.message ?? "The request failed.");
    }
    if (
      event.type === "response.output_item.done" &&
      event.item.type === "function_call" &&
      event.item.name === SAVE_SKILL_TOOL_NAME
    ) {
      args ??= event.item.arguments;
    }
  }
  // An aborted stream just ends, without an error.
  signal.throwIfAborted();
  if (args === undefined) throw new Error("The model sent no skill.");
  return readSkill(args);
}
