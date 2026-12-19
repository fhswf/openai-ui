import { describe, it, expect, vi } from "vitest";
import type { Tool } from "openai/resources/responses/responses.mjs";

vi.mock("../../../components/ui/toaster", () => ({
  toaster: { create: vi.fn() },
}));

import { uniqueClientToolName } from "../clientTools";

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
