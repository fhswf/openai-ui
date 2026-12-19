import { describe, it, expect } from "vitest";
import {
  settingsSummaries,
  SettingsSummaryInput,
} from "../settingsSummaries";

const DEFAULT_URL = "https://api.example.org/v1";

function summarize(overrides: Partial<SettingsSummaryInput> = {}) {
  return settingsSummaries({
    theme: "light",
    languageLabel: "Deutsch",
    baseUrl: DEFAULT_URL,
    defaultBaseUrl: DEFAULT_URL,
    privacyStatus: "unlocked",
    gptCount: 0,
    attachmentCount: 0,
    ...overrides,
  });
}

describe("settingsSummaries", () => {
  it("combines theme and language", () => {
    expect(summarize().get("general")).toEqual([
      { key: "settings_theme_light" },
      { text: "Deutsch" },
    ]);
  });

  it("skips an unknown theme and a missing language", () => {
    expect(
      summarize({ theme: "neon", languageLabel: undefined }).get("general"),
    ).toEqual([]);
  });

  it("tells the default endpoint from a custom one", () => {
    expect(summarize().get("connection")).toEqual([
      { key: "settings_summary_default_endpoint" },
    ]);
    expect(summarize({ baseUrl: "  " }).get("connection")).toEqual([
      { key: "settings_summary_default_endpoint" },
    ]);
    expect(
      summarize({ baseUrl: "https://my.proxy/v1" }).get("connection"),
    ).toEqual([{ key: "settings_summary_custom_endpoint" }]);
  });

  it("shows the privacy status", () => {
    expect(summarize({ privacyStatus: "locked" }).get("privacy")).toEqual([
      { key: "settings_summary_privacy_locked" },
    ]);
  });

  it("counts GPTs and attachments, but stays empty at zero", () => {
    const summaries = summarize({ gptCount: 3, attachmentCount: 0 });
    expect(summaries.get("gpts")).toEqual([{ text: "3" }]);
    expect(summaries.get("attachments")).toEqual([]);
  });

  it("has no summary for the backup section", () => {
    expect(summarize().get("backup")).toBeUndefined();
  });
});
