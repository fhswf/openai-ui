import React from "react";
import { Textarea } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import type { Skill } from "../../context/types";
import { useSkills } from "../../hooks";
import { SKILL_DESCRIPTION_MAX_LENGTH } from "../../utils/skills";
import { SettingsField } from "../SettingsRows";

/** Sagt dem GPT, wann der Skill gebraucht wird. */
export function SkillDescriptionField({ skill }: { skill: Skill }) {
  const { t } = useTranslation();
  const { updateSkill } = useSkills();

  return (
    <SettingsField
      label={t("settings_skill_description")}
      helperText={t("settings_skill_description_help")}
    >
      <Textarea
        resize="vertical"
        maxLength={SKILL_DESCRIPTION_MAX_LENGTH}
        value={skill.description}
        onChange={(event) => {
          updateSkill(skill.id, { description: event.target.value });
        }}
        data-testid="SkillDescriptionInput"
      />
    </SettingsField>
  );
}

/** Sagt dem GPT, was es mit dem geladenen Skill tun soll. */
export function SkillInstructionsField({ skill }: { skill: Skill }) {
  const { t } = useTranslation();
  const { updateSkill } = useSkills();

  return (
    <SettingsField label={t("settings_skill_instructions")}>
      <Textarea
        minH="16rem"
        resize="vertical"
        value={skill.instructions}
        onChange={(event) => {
          updateSkill(skill.id, { instructions: event.target.value });
        }}
        data-testid="SkillInstructionsInput"
      />
    </SettingsField>
  );
}
