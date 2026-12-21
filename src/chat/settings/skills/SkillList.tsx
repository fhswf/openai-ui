import React, { useState } from "react";
import { Box, Text } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { LuSparkles } from "react-icons/lu";
import type { Skill } from "../../context/types";
import { useCustomGpts, useSkills } from "../../hooks";
import { gptsUsingSkill, isUsableSkill } from "../../utils/skills";
import { useSettingsNavigation } from "../SettingsNavigationContext";
import {
  SettingsActionRow,
  SettingsGroup,
  SettingsLinkRow,
} from "../SettingsRows";
import { SkillGenerateDialog } from "./SkillGenerateDialog";
import { useSkillImport } from "./useSkillImport";

/** Alle Skills als Liste, darunter der Knopf zum Anlegen. */
export function SkillList() {
  const { t } = useTranslation();
  const { push } = useSettingsNavigation();
  const { skills, addSkill } = useSkills();
  const { openFilePicker, fileInput } = useSkillImport();
  const [generateOpen, setGenerateOpen] = useState(false);

  return (
    <Box data-tour="custom-gpt-skills">
      <SettingsGroup
        title={t("settings_skills_title")}
        footer={t("settings_skills_footer")}
        variant="card"
      >
        {skills.map((skill) => (
          <SettingsLinkRow
            key={skill.id}
            label={skill.name}
            description={<SkillMeta skill={skill} />}
            onClick={() => {
              push({ kind: "skill", skillId: skill.id });
            }}
            data-testid="SkillRow"
          />
        ))}
        <SettingsActionRow
          onClick={() => {
            push({ kind: "skill", skillId: addSkill() });
          }}
          data-testid="SkillAddBtn"
        >
          {t("settings_skill_add")}
        </SettingsActionRow>
        <SettingsActionRow
          onClick={() => {
            setGenerateOpen(true);
          }}
          data-testid="SkillGenerateBtn"
        >
          {t("settings_skill_generate")} <LuSparkles aria-hidden />
        </SettingsActionRow>
        <SettingsActionRow
          onClick={openFilePicker}
          data-testid="SkillImportBtn"
        >
          {t("settings_skill_import")}
        </SettingsActionRow>
      </SettingsGroup>
      {fileInput}
      <SkillGenerateDialog open={generateOpen} onOpenChange={setGenerateOpen} />
    </Box>
  );
}

/** Beschreibung und darunter, wo der Skill verwendet wird. */
function SkillMeta({ skill }: { skill: Skill }) {
  const { t } = useTranslation();
  const { customGpts } = useCustomGpts();
  const gptCount = gptsUsingSkill(customGpts, skill.id).length;

  return (
    <>
      {skill.description && (
        <Text as="span" display="block" lineClamp={2}>
          {skill.description}
        </Text>
      )}
      <Text as="span" display="block" fontSize="xs">
        {!isUsableSkill(skill) && (
          <Text as="span" color="orange.fg">
            {t("settings_skill_incomplete")}
            {" · "}
          </Text>
        )}
        {gptCount > 0
          ? t("settings_skill_used", { count: gptCount })
          : t("settings_skill_unused")}
      </Text>
    </>
  );
}
