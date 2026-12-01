import { describe, it, expect } from "vitest";
import { duplicateCustomGpt, moveCustomGpt } from "../customGpts";

const gptA = {
  id: "a",
  name: "Tutor",
  systemPrompt: "Prompt A",
  model: "gpt-6-luna",
  tools: ["Web Search"],
};
const gptB = { id: "b", name: "Coach", systemPrompt: "Prompt B" };
const gptC = { id: "c", name: "Mentor", systemPrompt: "Prompt C" };

describe("duplicateCustomGpt", () => {
  it("inserts the copy right after the original", () => {
    const result = duplicateCustomGpt([gptA, gptB], "a", "copy", "(Kopie)");

    expect(result.map((gpt) => gpt.id)).toEqual(["a", "copy", "b"]);
  });

  it("copies all settings with a new id and name", () => {
    const result = duplicateCustomGpt([gptA, gptB], "a", "copy", "(Kopie)");

    expect(result[1]).toEqual({ ...gptA, id: "copy", name: "Tutor (Kopie)" });
  });

  it("keeps the name within the length limit", () => {
    const longGpt = { ...gptA, name: "x".repeat(32) };

    const result = duplicateCustomGpt([longGpt], "a", "copy", "(Kopie)");

    expect(result[1].name).toHaveLength(32);
    expect(result[1].name.endsWith(" (Kopie)")).toBe(true);
  });

  it("does not change the original list", () => {
    const list = [gptA, gptB];

    duplicateCustomGpt(list, "a", "copy", "(Kopie)");

    expect(list).toHaveLength(2);
  });

  it("returns the same list for an unknown id", () => {
    const list = [gptA, gptB];

    expect(duplicateCustomGpt(list, "unknown", "copy", "(Kopie)")).toBe(list);
  });
});

describe("moveCustomGpt", () => {
  const list = [gptA, gptB, gptC];
  const ids = (gpts: { id: string }[]) => gpts.map((gpt) => gpt.id);

  it("moves a GPT up", () => {
    expect(ids(moveCustomGpt(list, "b", "up"))).toEqual(["b", "a", "c"]);
  });

  it("moves a GPT down", () => {
    expect(ids(moveCustomGpt(list, "b", "down"))).toEqual(["a", "c", "b"]);
  });

  it("keeps the list when the first GPT moves up", () => {
    expect(moveCustomGpt(list, "a", "up")).toBe(list);
  });

  it("keeps the list when the last GPT moves down", () => {
    expect(moveCustomGpt(list, "c", "down")).toBe(list);
  });

  it("keeps the list for an unknown id", () => {
    expect(moveCustomGpt(list, "unknown", "up")).toBe(list);
  });

  it("does not change the original list", () => {
    moveCustomGpt(list, "b", "up");

    expect(ids(list)).toEqual(["a", "b", "c"]);
  });
});
