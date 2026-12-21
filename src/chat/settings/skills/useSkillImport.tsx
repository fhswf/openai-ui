import React, { useRef } from "react";
import { useTranslation } from "react-i18next";
import { toaster } from "../../../components/ui/toaster";
import { useSkills } from "../../hooks";
import { readSkillFile, SkillImportError } from "../../utils/skillImport";
import { SKILL_LIBRARY_MAX_BYTES } from "../../utils/skills";

/** Datei-Import eines Skills: versteckter Datei-Dialog plus Meldungen. */
export function useSkillImport() {
  const { t } = useTranslation();
  const { skills, addSkill } = useSkills();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const importFile = async (file: File) => {
    try {
      // Riesige Dateien gar nicht erst einlesen.
      if (file.size > SKILL_LIBRARY_MAX_BYTES) {
        throw new SkillImportError("too_large");
      }
      const text = await file.text();
      const skill = readSkillFile(
        file.name,
        text,
        skills,
        t("skill_default_name"),
      );
      addSkill(skill);
      toaster.create({
        title: t("custom_gpt_import_success", { name: skill.name }),
        type: "success",
        duration: 4000,
      });
    } catch (error) {
      console.error("Could not import skill: %o", error);
      const code =
        error instanceof SkillImportError ? error.code : "unreadable";
      toaster.create({
        title: t("custom_gpt_import_failed"),
        description: t(`settings_skill_import_error_${code}`),
        type: "error",
        duration: 6000,
      });
    }
  };

  return {
    openFilePicker: () => fileInputRef.current?.click(),
    fileInput: (
      <input
        ref={fileInputRef}
        type="file"
        accept=".md,.markdown,text/markdown"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Dieselbe Datei soll sich erneut auswählen lassen.
          event.target.value = "";
          if (file) void importFile(file);
        }}
        data-testid="SkillImportInput"
      />
    ),
  };
}
