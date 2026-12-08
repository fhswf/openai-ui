import { describe, it, expect } from "vitest";
import {
  activeGptId,
  activeSection,
  createSettingsStack,
  currentPage,
  popPage,
  pushPage,
  SettingsStack,
} from "../settingsNavigation";

describe("createSettingsStack", () => {
  it("starts on the home page", () => {
    expect(createSettingsStack()).toEqual([{ kind: "home" }]);
  });

  it("opens a section directly, e.g. from a tour", () => {
    expect(createSettingsStack("gpts")).toEqual([
      { kind: "home" },
      { kind: "section", section: "gpts" },
    ]);
  });
});

describe("pushPage and popPage", () => {
  it("goes forward and back again", () => {
    const start = createSettingsStack("gpts");
    const editing = pushPage(start, { kind: "gpt", gptId: "a" });

    expect(currentPage(editing)).toEqual({ kind: "gpt", gptId: "a" });
    expect(popPage(editing)).toEqual(start);
  });

  it("does not change the old stack", () => {
    const start = createSettingsStack("gpts");
    pushPage(start, { kind: "gpt", gptId: "a" });

    expect(start).toHaveLength(2);
  });

  it("never pops the home page", () => {
    const home = createSettingsStack();

    expect(popPage(home)).toEqual([{ kind: "home" }]);
  });
});

describe("currentPage", () => {
  it("falls back to home for an empty stack", () => {
    expect(currentPage([])).toEqual({ kind: "home" });
  });
});

describe("activeSection and activeGptId", () => {
  const fieldPage: SettingsStack = [
    { kind: "home" },
    { kind: "section", section: "gpts" },
    { kind: "gpt", gptId: "a" },
    { kind: "gptField", gptId: "a", field: "prompt" },
  ];

  it("finds the section below a GPT sub-page", () => {
    expect(activeSection(fieldPage)).toBe("gpts");
  });

  it("finds the GPT that a field page belongs to", () => {
    expect(activeGptId(fieldPage)).toBe("a");
  });

  it("returns undefined on the home page", () => {
    expect(activeSection(createSettingsStack())).toBeUndefined();
    expect(activeGptId(createSettingsStack())).toBeUndefined();
  });
});
