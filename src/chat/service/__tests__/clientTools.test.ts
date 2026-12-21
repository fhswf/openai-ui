import { describe, it, expect, vi } from "vitest";
import type {
  ResponseFunctionToolCall,
  Tool,
} from "openai/resources/responses/responses.mjs";

vi.mock("../../../components/ui/toaster", () => ({
  toaster: { create: vi.fn() },
}));

import { createSkillClientTool, uniqueClientToolName } from "../clientTools";

const functionTool = (name: string) => ({ type: "function", name }) as Tool;

describe("uniqueClientToolName", () => {
  it("keeps the name when no other function uses it", () => {
    const tools = [functionTool("get_weather"), { type: "web_search_preview" }];

    expect(uniqueClientToolName("load_skill", tools as Tool[])).toBe(
      "load_skill",
    );
  });

  it("adds the next free number when the name is taken", () => {
    const tools = [functionTool("load_skill"), functionTool("load_skill_2")];

    expect(uniqueClientToolName("load_skill", tools)).toBe("load_skill_3");
  });
});

describe("createSkillClientTool", () => {
  const apa = {
    id: "s1",
    name: "apa",
    description: "When citing",
    instructions: "Use APA",
  };
  const code = { ...apa, id: "s2", name: "code", instructions: "Review code" };
  const loadCall = (args: string, callId = "call_1") =>
    ({ call_id: callId, arguments: args }) as ResponseFunctionToolCall;

  it("offers the skill names to the model", () => {
    const { definition } = createSkillClientTool([apa, code], "load_skill");

    expect(definition.name).toBe("load_skill");
    expect(definition.parameters).toMatchObject({
      properties: { name: { enum: ["apa", "code"] } },
    });
  });

  it("returns the instructions but does not store them", async () => {
    const tool = createSkillClientTool([apa, code], "load_skill");

    expect(await tool.run(loadCall('{"name":"code"}'))).toEqual({
      output: "Review code",
      toolCall: {
        id: "skill_local_call_1",
        type: "skill_call",
        status: "completed",
        name: "code",
        skill_id: "s2",
      },
    });
  });

  it("sends the instructions only once per answer", async () => {
    const tool = createSkillClientTool([apa], "load_skill");
    await tool.run(loadCall('{"name":"apa"}'));

    const second = await tool.run(loadCall('{"name":"apa"}', "call_2"));

    expect(second.output).not.toContain("Use APA");
    expect(second.toolCall).toBeUndefined();
  });

  it.each(['{"name":"other"}', "{", "null"])(
    "reports an unusable call to the model: %s",
    async (args) => {
      const tool = createSkillClientTool([apa], "load_skill");
      const result = await tool.run(loadCall(args));

      expect(result.output).toContain("Available skills: apa");
      expect(result.toolCall).toMatchObject({ status: "failed" });
    },
  );
});
