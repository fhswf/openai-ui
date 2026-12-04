import { describe, it, expect } from "vitest";
import {
  CUSTOM_GPT_EXPORT_FORMAT,
  serializeCustomGpt,
} from "../customGptTransfer";

const now = new Date("2026-12-04T10:00:00.000Z");

const customGpt = {
  id: "gpt-1",
  name: "Mathe-Tutor",
  systemPrompt: "Du bist ein Mathe-Tutor.",
  model: "gpt-6-luna",
  tools: ["Web Search"],
  icon: "book",
  color: "teal",
  favorite: true,
  knowledgeStoreIds: ["vs_mathe"],
  knowledgeOnly: true,
};

describe("serializeCustomGpt", () => {
  it("exports the settings with format, version and date", () => {
    const result = serializeCustomGpt(customGpt, ["Skript Mathe"], now);

    expect(result.format).toBe(CUSTOM_GPT_EXPORT_FORMAT);
    expect(result.version).toBe(1);
    expect(result.exportedAt).toBe("2026-12-04T10:00:00.000Z");
    expect(result.gpt.name).toBe("Mathe-Tutor");
    expect(result.gpt.tools).toEqual(["Web Search"]);
  });

  it("leaves out internal fields", () => {
    const result = serializeCustomGpt(customGpt, ["Skript Mathe"], now);

    expect(result.gpt).not.toHaveProperty("id");
    expect(result.gpt).not.toHaveProperty("favorite");
    expect(result.gpt).not.toHaveProperty("knowledgeStoreIds");
    expect(result.gpt).not.toHaveProperty("knowledgeOnly");
  });

  it("passes collections only as a hint", () => {
    const withKnowledge = serializeCustomGpt(customGpt, ["Skript Mathe"], now);
    expect(withKnowledge.knowledge).toEqual({
      collectionNames: ["Skript Mathe"],
      knowledgeOnly: true,
    });

    const withoutKnowledge = serializeCustomGpt(
      { ...customGpt, knowledgeStoreIds: undefined },
      ["Skript Mathe"],
      now,
    );
    expect(withoutKnowledge.knowledge).toBe(undefined);
  });
});
