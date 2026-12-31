import { describe, it, expect } from "vitest";
import { parseSkillMd, serializeSkillMd } from "../skillMd";

/** Description read from a header with the given lines. */
const descriptionOf = (...lines: string[]) =>
  parseSkillMd(["---", "name: apa", ...lines, "---", "Text"].join("\n"))
    .description;

describe("parseSkillMd", () => {
  it("reads name, description and instructions", () => {
    const text = `---
name: zitieren-nach-apa
description: Use when citing sources.
---

# APA

- Author, year
`;

    expect(parseSkillMd(text)).toEqual({
      name: "zitieren-nach-apa",
      description: "Use when citing sources.",
      instructions: "# APA\n\n- Author, year",
    });
  });

  it.each([
    ["plain text with a colon", "Use for: citing", "Use for: citing"],
    ["a comment", "Citing # internal", "Citing"],
    ["a hash inside a word", "Use for C#", "Use for C#"],
    ["double quotes", '"Say \\"hi\\" # now"', 'Say "hi" # now'],
    ["an unknown escape", '"A \\d"', "A \\d"],
    ["single quotes", "'It''s fine' # note", "It's fine"],
    ["nothing", "", ""],
  ])("reads a description with %s", (_label, value, expected) => {
    expect(descriptionOf(`description: ${value}`)).toBe(expected);
  });

  it("joins the lines of a folded text", () => {
    expect(
      descriptionOf(
        "description: >-",
        "  Use when",
        "  citing.",
        "",
        "  Not for code.",
        "license: MIT",
      ),
    ).toBe("Use when citing.\nNot for code.");
  });

  it("keeps the lines of a literal text", () => {
    expect(descriptionOf("description: |", "  One", "    Two")).toBe(
      "One\n  Two",
    );
  });

  it("continues unquoted text on indented lines", () => {
    expect(descriptionOf("description: Use when", "  citing")).toBe(
      "Use when citing",
    );
    expect(descriptionOf("description:", "  Use when", "  citing")).toBe(
      "Use when citing",
    );
  });

  it("ignores other fields, lists and nested values", () => {
    expect(
      descriptionOf(
        "description: Citing",
        "allowed-tools:",
        "- Read",
        "metadata:",
        "  description: nested",
      ),
    ).toBe("Citing");
  });

  it("handles Windows line endings and a byte order mark", () => {
    const text = "\uFEFF---\r\nname: apa\r\ndescription: Citing\r\n---\r\nText";

    expect(parseSkillMd(text)).toEqual({
      name: "apa",
      description: "Citing",
      instructions: "Text",
    });
  });

  it("takes a file without header as instructions", () => {
    expect(parseSkillMd("# APA\n\nText", "Zitieren")).toEqual({
      name: "zitieren",
      description: "",
      instructions: "# APA\n\nText",
    });
  });

  it("takes an unclosed header as text", () => {
    expect(parseSkillMd("---\nname: apa").instructions).toBe("---\nname: apa");
  });

  it("keeps horizontal rules in the instructions", () => {
    const text = "---\nname: apa\n---\nOne\n\n---\n\nTwo";

    expect(parseSkillMd(text).instructions).toBe("One\n\n---\n\nTwo");
  });

  it("converts the name and falls back to the file name", () => {
    expect(parseSkillMd("---\nname: My Skill\n---\n").name).toBe("my-skill");
    expect(parseSkillMd("---\nname: '!'\n---\n", "Übung").name).toBe("uebung");
  });
});

describe("parseSkillMd with unusual headers", () => {
  it("needs a space after the colon", () => {
    expect(parseSkillMd("---\nname:apa\n---\nText", "file").name).toBe("file");
  });

  it("allows a comment before a multi-line text", () => {
    expect(
      descriptionOf("description: > # note", "  Use when", "  citing"),
    ).toBe("Use when citing");
  });

  // A regular expression with nested repetition needs many seconds for this
  // line and runs into the time limit of the test.
  it("reads a crafted line quickly", () => {
    const spaces = " ".repeat(200_000);

    expect(descriptionOf(`description:${spaces}\u2028x\u2028x`)).toBe(
      "x\u2028x",
    );
  });
});

describe("serializeSkillMd", () => {
  it("writes a header and the instructions", () => {
    expect(
      serializeSkillMd({
        name: "apa",
        description: "Use for: citing",
        instructions: "# APA",
      }),
    ).toBe('---\nname: "apa"\ndescription: "Use for: citing"\n---\n\n# APA\n');
  });

  it.each([
    ["special characters", 'Use "this": # or \\that\nand äöü 🎓'],
    ["an empty description", ""],
    ["a fence in the description", "One\n---\nTwo"],
  ])("can be read again with %s", (_label, description) => {
    const skill = {
      name: "apa",
      description,
      instructions: "---\nOne\n---\nTwo",
    };

    expect(parseSkillMd(serializeSkillMd(skill))).toEqual(skill);
  });
});
