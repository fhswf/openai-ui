import { describe, it, expect } from "vitest";
import type { CustomGpt } from "../../context/types";
import { describeCustomGpt } from "../gpts/describeCustomGpt";

const base: CustomGpt = { id: "gpt-1", name: "Tutor", systemPrompt: "" };

const keys = (customGpt: CustomGpt) =>
  describeCustomGpt(customGpt).map((part) => part.key);

describe("describeCustomGpt", () => {
  it("only mentions the default model for a plain GPT", () => {
    expect(describeCustomGpt(base)).toEqual([
      { key: "settings_gpt_meta_default_model" },
    ]);
  });

  it("names its own model", () => {
    expect(describeCustomGpt({ ...base, model: "gpt-5" })[0]).toEqual({
      key: "settings_gpt_meta_model",
      values: { model: "gpt-5" },
    });
  });

  it("counts its own tools and says so when none are selected", () => {
    expect(describeCustomGpt({ ...base, tools: [] })[1]).toEqual({
      key: "settings_gpt_meta_no_tools",
    });
    expect(describeCustomGpt({ ...base, tools: ["web", "code"] })[1]).toEqual(
      { key: "settings_gpt_meta_tools", values: { count: 2 } },
    );
  });

  it("counts collections and adds knowledge-only after them", () => {
    expect(
      keys({ ...base, knowledgeStoreIds: ["a", "b"], knowledgeOnly: true }),
    ).toEqual([
      "settings_gpt_meta_default_model",
      "settings_gpt_meta_knowledge",
      "settings_gpt_meta_knowledge_only",
    ]);
  });

  it("ignores knowledge-only without own collections", () => {
    expect(keys({ ...base, knowledgeOnly: true })).toEqual([
      "settings_gpt_meta_default_model",
    ]);
    expect(
      keys({ ...base, knowledgeStoreIds: [], knowledgeOnly: true }),
    ).toEqual(["settings_gpt_meta_default_model", "settings_gpt_meta_no_knowledge"]);
  });

  it("says which skills it may load", () => {
    expect(describeCustomGpt({ ...base, skills: "all" })[1]).toEqual({
      key: "settings_gpt_meta_all_skills",
    });
    expect(describeCustomGpt({ ...base, skills: [] })[1]).toEqual({
      key: "settings_gpt_meta_no_skills",
    });
    expect(describeCustomGpt({ ...base, skills: ["a", "b"] })[1]).toEqual({
      key: "settings_gpt_meta_skills",
      values: { count: 2 },
    });
  });

  it("mentions when the bot starts the conversation", () => {
    expect(keys({ ...base, botStarts: true })).toContain(
      "settings_gpt_meta_bot_starts",
    );
  });
});
