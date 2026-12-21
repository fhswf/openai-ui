import { describe, it, expect } from "vitest";
import {
  CUSTOM_GPT_EXPORT_FORMAT,
  customGptExportFileName,
  mergeImportedSkills,
  parseCustomGptImport,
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

describe("parseCustomGptImport", () => {
  const fullGpt = {
    ...customGpt,
    sharePurpose: "Fasse die Seite zusammen.",
    shareTitle: "Zusammenfassung",
    botStarts: true,
    reasoningEffort: "high" as const,
  };
  const exported = () =>
    JSON.stringify(serializeCustomGpt(fullGpt, ["Skript Mathe"], now));
  const fileWith = (data: Record<string, unknown>) =>
    JSON.stringify({
      format: CUSTOM_GPT_EXPORT_FORMAT,
      version: 1,
      gpt: { name: "Tutor", systemPrompt: "Prompt" },
      ...data,
    });

  it("creates a new GPT with a new id", () => {
    const { gpt } = parseCustomGptImport(exported(), "new-id");

    expect(gpt.id).toBe("new-id");
    expect(gpt.name).toBe("Mathe-Tutor");
  });

  it("does not take over internal fields", () => {
    const file = fileWith({
      gpt: {
        name: "Tutor",
        systemPrompt: "Prompt",
        favorite: true,
        knowledgeStoreIds: ["vs_fremd"],
        knowledgeOnly: true,
      },
    });

    const { gpt } = parseCustomGptImport(file, "new-id");

    expect(gpt.favorite).toBeUndefined();
    expect(gpt.knowledgeStoreIds).toBeUndefined();
    expect(gpt.knowledgeOnly).toBeUndefined();
  });

  it("rejects broken JSON", () => {
    expect(() => parseCustomGptImport("{ kaputt", "new-id")).toThrow(
      expect.objectContaining({ code: "invalid_json" }),
    );
  });

  it("rejects files of another format", () => {
    expect(() =>
      parseCustomGptImport(JSON.stringify({ format: "other" }), "new-id"),
    ).toThrow(expect.objectContaining({ code: "wrong_format" }));
  });

  it("rejects newer versions", () => {
    expect(() =>
      parseCustomGptImport(fileWith({ version: 3 }), "new-id"),
    ).toThrow(expect.objectContaining({ code: "unsupported_version" }));
  });

  it("accepts the current version", () => {
    expect(() =>
      parseCustomGptImport(fileWith({ version: 1 }), "new-id"),
    ).not.toThrow();
  });

  it("requires name and system prompt", () => {
    expect(() =>
      parseCustomGptImport(fileWith({ gpt: { name: "Tutor" } }), "new-id"),
    ).toThrow(expect.objectContaining({ code: "invalid_gpt" }));
  });

  it("shortens long names", () => {
    const file = fileWith({
      gpt: { name: "x".repeat(50), systemPrompt: "Prompt" },
    });

    expect(parseCustomGptImport(file, "new-id").gpt.name).toHaveLength(32);
  });

  it("drops invalid optional values", () => {
    const file = fileWith({
      gpt: {
        name: "Tutor",
        systemPrompt: "Prompt",
        reasoningEffort: "turbo",
        tools: [1, "Web Search"],
        botStarts: "yes",
      },
    });

    const { gpt } = parseCustomGptImport(file, "new-id");

    expect(gpt.reasoningEffort).toBeUndefined();
    expect(gpt.tools).toEqual(["Web Search"]);
    expect(gpt.botStarts).toBeUndefined();
  });

  it("keeps the collections as a hint", () => {
    const { knowledge } = parseCustomGptImport(exported(), "new-id");

    expect(knowledge).toEqual({
      collectionNames: ["Skript Mathe"],
      knowledgeOnly: true,
    });
  });

  it("has no hint without collections", () => {
    const { knowledge } = parseCustomGptImport(fileWith({}), "new-id");

    expect(knowledge).toBeUndefined();
  });

  it("round-trips all shared settings", () => {
    const { gpt } = parseCustomGptImport(exported(), "new-id");

    expect(gpt).toEqual({
      id: "new-id",
      name: fullGpt.name,
      systemPrompt: fullGpt.systemPrompt,
      sharePurpose: fullGpt.sharePurpose,
      shareTitle: fullGpt.shareTitle,
      botStarts: fullGpt.botStarts,
      model: fullGpt.model,
      reasoningEffort: fullGpt.reasoningEffort,
      tools: fullGpt.tools,
      icon: fullGpt.icon,
      color: fullGpt.color,
    });
  });
});

describe("skills in exports", () => {
  const skill = (id: string, name: string, instructions = "Text") => ({
    id,
    name,
    description: "When needed",
    instructions,
  });
  const content = (name: string, instructions = "Text") => ({
    name,
    description: "When needed",
    instructions,
  });
  const library = [
    skill("s1", "apa"),
    skill("s2", "code"),
    skill("s3", "x", ""),
  ];
  const exportWith = (skills: "all" | string[] | undefined) =>
    serializeCustomGpt({ ...customGpt, skills }, [], now, library);
  const importWith = (skills: unknown) =>
    parseCustomGptImport(
      JSON.stringify({ ...exportWith(["s1"]), skills }),
      "new-id",
    );

  it("exports the contents of the chosen skills without their IDs", () => {
    const result = exportWith(["s2", "deleted"]);

    expect(result.version).toBe(2);
    expect(result.skills).toEqual([content("code")]);
    expect(result.gpt).not.toHaveProperty("skills");
  });

  it("exports all complete skills when the GPT uses all", () => {
    expect(exportWith("all").skills).toEqual([content("apa"), content("code")]);
  });

  it("keeps version 1 without skills", () => {
    for (const result of [exportWith(undefined), exportWith([])]) {
      expect(result.version).toBe(1);
      expect(result).not.toHaveProperty("skills");
    }
  });

  it("reads the skills back", () => {
    const imported = parseCustomGptImport(
      JSON.stringify(exportWith("all")),
      "new-id",
    );

    expect(imported.skills).toEqual([content("apa"), content("code")]);
    expect(imported.gpt.skills).toBeUndefined();
  });

  it.each([
    ["no list", "all"],
    ["a missing field", [{ name: "apa", description: "x" }]],
    ["no usable name", [content("!!")]],
    ["empty instructions", [content("apa", " ")]],
    [
      "a long description",
      [{ ...content("apa"), description: "a".repeat(1025) }],
    ],
    ["a large skill", [content("apa", "a".repeat(50 * 1024))]],
    [
      "too much in total",
      Array.from({ length: 7 }, (_, i) =>
        content(`s${i}`, "a".repeat(49 * 1024)),
      ),
    ],
  ])("rejects skills with %s", (_label, skills) => {
    expect(() => importWith(skills)).toThrow(
      expect.objectContaining({ code: "invalid_skills" }),
    );
  });

  describe("mergeImportedSkills", () => {
    const createId = () => "new";

    it("reuses a skill with the same content", () => {
      expect(mergeImportedSkills(library, [content("apa")], createId)).toEqual({
        library,
        skillIds: ["s1"],
      });
    });

    it("adds a changed skill under a new name", () => {
      const result = mergeImportedSkills(
        library,
        [content("apa", "Other")],
        createId,
      );

      expect(result.skillIds).toEqual(["new"]);
      expect(result.library).toEqual([
        ...library,
        skill("new", "apa-2", "Other"),
      ]);
      // Importing the same file again finds the numbered copy.
      expect(
        mergeImportedSkills(
          result.library,
          [content("apa", "Other")],
          createId,
        ),
      ).toEqual(result);
    });

    it("rejects skills that no longer fit into the library", () => {
      const full = [skill("s1", "big", "a".repeat(299 * 1024))];

      expect(() =>
        mergeImportedSkills(full, [content("apa", "a".repeat(2048))], createId),
      ).toThrow(expect.objectContaining({ code: "skill_library_full" }));
      expect(() => mergeImportedSkills(full, [], createId)).not.toThrow();
    });
  });
});

describe("customGptExportFileName", () => {
  it("builds a safe file name from the GPT name", () => {
    expect(customGptExportFileName("Mathe-Tutor für Übungen!")).toBe(
      "mathe-tutor-fur-ubungen.kimpuls-gpt.json",
    );
  });

  it("falls back to a default name", () => {
    expect(customGptExportFileName("  !!  ")).toBe(
      "custom-gpt.kimpuls-gpt.json",
    );
  });
});
