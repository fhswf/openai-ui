import { describe, it, expect } from "vitest";
import type { CustomGpt } from "../../context/types";
import {
  enableSkillForGpt,
  gptsUsingSkill,
  isUsableSkill,
  normalizeSkillName,
  removeSkillFromGpts,
  skillLibrarySize,
  skillSize,
  SKILL_NAME_MAX_LENGTH,
  toSkillNameInput,
  uniqueSkillName,
} from "../skills";

const skill = {
  id: "s1",
  name: "apa",
  description: "When citing",
  instructions: "Use APA",
};

describe("skill names", () => {
  it.each([
    ["Zitieren nach APA", "zitieren-nach-apa"],
    ["  Übung: Größe & Café! ", "uebung-groesse-cafe"],
    ["u\u0308bung", "uebung"],
    ["!?", ""],
  ])("converts %s", (text, expected) => {
    expect(normalizeSkillName(text)).toBe(expected);
  });

  it("keeps a trailing hyphen only while typing", () => {
    expect(toSkillNameInput("zitieren ")).toBe("zitieren-");
    expect(normalizeSkillName("zitieren ")).toBe("zitieren");
  });

  it("limits the length", () => {
    expect(normalizeSkillName("a".repeat(100))).toHaveLength(
      SKILL_NAME_MAX_LENGTH,
    );
  });
});

describe("uniqueSkillName", () => {
  it("keeps a free name", () => {
    expect(uniqueSkillName("apa", ["mla"])).toBe("apa");
  });

  it("uses the next free number", () => {
    expect(uniqueSkillName("apa", ["apa", "apa-2"])).toBe("apa-3");
  });

  it("stays within the length limit", () => {
    const longName = "a".repeat(SKILL_NAME_MAX_LENGTH);
    const result = uniqueSkillName(longName, [longName]);

    expect(result).toHaveLength(SKILL_NAME_MAX_LENGTH);
    expect(result.endsWith("-2")).toBe(true);
  });

  it("does not create a double hyphen when shortening", () => {
    const longName = `${"a".repeat(61)}-bb`;

    expect(uniqueSkillName(longName, [longName])).toBe(`${"a".repeat(61)}-2`);
  });
});

describe("isUsableSkill", () => {
  it("needs a name, a description and instructions", () => {
    expect(isUsableSkill(skill)).toBe(true);
    expect(isUsableSkill({ ...skill, name: "" })).toBe(false);
    expect(isUsableSkill({ ...skill, description: " " })).toBe(false);
    expect(isUsableSkill({ ...skill, instructions: "" })).toBe(false);
  });
});

describe("skill size", () => {
  const small = { ...skill, name: "a", description: "ä", instructions: "€" };

  it("counts bytes instead of characters", () => {
    expect(skillSize(small)).toBe(6);
  });

  it("adds up the library", () => {
    expect(skillLibrarySize([])).toBe(0);
    expect(skillLibrarySize([small, small])).toBe(12);
  });
});

describe("skills of custom GPTs", () => {
  const gpt = (id: string, skills?: CustomGpt["skills"]): CustomGpt => ({
    id,
    name: id,
    systemPrompt: "",
    skills,
  });
  const none = gpt("none");
  const all = gpt("all", "all");
  const some = gpt("some", ["s1", "s2"]);
  const gpts = [none, all, some];

  it("finds the GPTs that use a skill", () => {
    expect(gptsUsingSkill(gpts, "s1")).toEqual([all, some]);
    expect(gptsUsingSkill(gpts, "s9")).toEqual([all]);
  });

  it("enables a skill for one GPT only", () => {
    expect(enableSkillForGpt(gpts, "none", "s3")).toEqual([
      gpt("none", ["s3"]),
      all,
      some,
    ]);
    expect(enableSkillForGpt(gpts, "some", "s3")[2].skills).toEqual([
      "s1",
      "s2",
      "s3",
    ]);
  });

  it("keeps the setting of a GPT that uses all skills", () => {
    expect(enableSkillForGpt(gpts, "all", "s3")).toEqual(gpts);
  });

  it("removes a deleted skill from the lists", () => {
    expect(removeSkillFromGpts(gpts, "s1")).toEqual([
      none,
      all,
      gpt("some", ["s2"]),
    ]);
  });
});
