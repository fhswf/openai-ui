import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import type { Skill } from "../../context/types";
import { useSkills } from "../../hooks";
import { normalizeSkillName, toSkillNameInput } from "../../utils/skills";
import { SettingsField, SettingsInput } from "../SettingsRows";

/**
 * Name des Skills, beim Tippen in kebab-case umgewandelt. Gespeichert wird nur
 * ein gültiger, freier Name; bis dahin bleibt der letzte gültige bestehen.
 */
export function SkillNameField({ skill }: { skill: Skill }) {
  const { t } = useTranslation();
  const { skills, updateSkill } = useSkills();
  const [draft, setDraft] = useState(skill.name);

  const isTaken = (name: string) =>
    skills.some((other) => other.id !== skill.id && other.name === name);

  const handleChange = (text: string) => {
    const nextDraft = toSkillNameInput(text);
    setDraft(nextDraft);
    const name = normalizeSkillName(nextDraft);
    if (name && !isTaken(name)) updateSkill(skill.id, { name });
  };

  const draftName = normalizeSkillName(draft);
  let error: string | undefined;
  if (!draftName) error = t("settings_skill_name_required");
  else if (isTaken(draftName)) error = t("settings_skill_name_taken");

  return (
    <SettingsField label={t("settings_skill_name")} error={error}>
      <SettingsInput
        value={draft}
        onChange={(event) => {
          handleChange(event.target.value);
        }}
        // Beim Verlassen zeigt das Feld wieder den gespeicherten Namen.
        onBlur={() => {
          setDraft(skill.name);
        }}
        data-testid="SkillNameInput"
      />
    </SettingsField>
  );
}
