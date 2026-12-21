import { beforeEach, describe, expect, it, vi } from "vitest";

const { create } = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock("openai", () => {
  class OpenAI {
    responses = { create };
  }
  class APIError extends Error {}
  return { default: OpenAI, APIError };
});
vi.mock("../../../components/ui/toaster", () => ({
  toaster: { create: vi.fn() },
}));
vi.mock("../../component/McpToast", () => ({ showMcpApprovalToast: vi.fn() }));
vi.mock("@sentry/react", () => ({ captureException: vi.fn() }));

import { initState } from "../../context/initState";
import { generateSkill } from "../generateSkill";

const skill = {
  name: "Zitieren nach APA",
  description: "Wenn Quellen zitiert werden",
  instructions: "Nutze APA 7.",
};

async function* streamOf(events: unknown[]) {
  yield* events;
}

const saveSkill = (args: string) => ({
  type: "response.output_item.done",
  item: { type: "function_call", name: "save_skill", arguments: args },
});

const generate = (signal = new AbortController().signal) =>
  generateSkill(initState.options, "Soll nach APA zitieren", signal);

describe("generateSkill", () => {
  beforeEach(() => {
    create.mockReset();
  });

  it("asks the model for one skill and returns it", async () => {
    create.mockResolvedValue(streamOf([saveSkill(JSON.stringify(skill))]));
    const { signal } = new AbortController();

    await expect(generate(signal)).resolves.toEqual({
      ...skill,
      name: "zitieren-nach-apa",
    });

    const [body, requestOptions] = create.mock.calls[0];
    expect(body).toMatchObject({
      model: initState.options.openai.model,
      tool_choice: "required",
      stream: true,
    });
    expect(body.input.at(-1)).toEqual({
      role: "user",
      content: "Soll nach APA zitieren",
    });
    expect(body.tools).toHaveLength(1);
    expect(requestOptions.signal).toBe(signal);
  });

  it.each([
    ["no function call", []],
    ["cut off arguments", [saveSkill('{"name":"apa"')]],
    [
      "an empty field",
      [saveSkill(JSON.stringify({ ...skill, instructions: " " }))],
    ],
    ["another type", [saveSkill("null")]],
    ["an error in the stream", [{ type: "error", message: "overloaded" }]],
    [
      "a failed response",
      [{ type: "response.failed", response: { error: { message: "failed" } } }],
    ],
  ])("rejects %s", async (_label, events) => {
    create.mockResolvedValue(streamOf(events));

    await expect(generate()).rejects.toThrow();
  });

  it("returns nothing after the user has cancelled", async () => {
    const controller = new AbortController();
    create.mockResolvedValue(streamOf([saveSkill(JSON.stringify(skill))]));
    controller.abort();

    await expect(generate(controller.signal)).rejects.toMatchObject({
      name: "AbortError",
    });
  });
});
