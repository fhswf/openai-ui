import { describe, it, expect } from "vitest";
import { readSkillFile } from "../skillImport";

const apa = {
  id: "s1",
  name: "apa",
  description: "When citing",
  instructions: "Use APA",
};
const APA_FILE = `---
name: apa
description: When citing
---
Use APA`;

const read = (text: string, fileName = "SKILL.md", library = [apa]) =>
  readSkillFile(fileName, text, library, "new-skill");

describe("readSkillFile", () => {
  it("reads a skill", () => {
    expect(read(APA_FILE, "SKILL.md", [])).toEqual({
      name: "apa",
      description: "When citing",
      instructions: "Use APA",
    });
  });

  it("numbers a name that is already taken", () => {
    expect(read(APA_FILE).name).toBe("apa-2");
  });

  it("falls back to the file name, but not to SKILL.md", () => {
    expect(read("Text", "Mein Stil.md").name).toBe("mein-stil");
    expect(read("Text", "SKILL.md").name).toBe("new-skill");
    expect(read("Text", "日本.md").name).toBe("new-skill");
  });

  it("accepts a file without a description", () => {
    expect(read("Text").description).toBe("");
  });

  it.each([
    ["empty", "---\nname: apa\n---\n"],
    [
      "description_too_long",
      `---\ndescription: ${"a".repeat(1025)}\n---\nText`,
    ],
    ["too_large", "a".repeat(50 * 1024)],
  ])("rejects a file with the code %s", (code, text) => {
    expect(() => read(text)).toThrow(expect.objectContaining({ code }));
  });

  it("rejects a file that no longer fits into the library", () => {
    const full = [{ ...apa, instructions: "a".repeat(299 * 1024) }];

    expect(() => read("a".repeat(2048), "a.md", full)).toThrow(
      expect.objectContaining({ code: "library_full" }),
    );
  });
});
