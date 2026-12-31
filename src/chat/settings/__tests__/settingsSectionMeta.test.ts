import { describe, it, expect } from "vitest";
import {
  getSettingsSectionMeta,
  settingsSectionGroups,
} from "../settingsSectionMeta";

describe("getSettingsSectionMeta", () => {
  // Eine Map prüft anders als ein Record nicht beim Kompilieren, ob jeder Bereich
  // einen Eintrag hat; ein fehlender fiele still auf "Allgemein" zurück.
  it.each(settingsSectionGroups.flat())("has its own entry for %s", (id) => {
    expect(getSettingsSectionMeta(id).labelKey).toBe(`settings_section_${id}`);
  });
});
