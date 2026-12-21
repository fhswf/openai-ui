import React from "react";
import { Box, Button, Text } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { LuArrowLeft } from "react-icons/lu";
import type { Skill } from "../../context/types";
import { useCustomGpts, useSkills } from "../../hooks";
import { downloadTextFile } from "../../utils/settings";
import { serializeSkillMd } from "../../utils/skillMd";
import { gptsUsingSkill, SKILL_MAX_BYTES, skillSize } from "../../utils/skills";
import { useSettingsNavigation } from "../SettingsNavigationContext";
import { SettingsActionRow, SettingsGroup } from "../SettingsRows";
import { SkillNameField } from "./SkillNameField";
import {
  SkillDescriptionField,
  SkillInstructionsField,
} from "./SkillTextFields";

/** Bearbeiten-Ansicht eines Skills, für Desktop und mobil. */
export function SkillEditor({ skillId }: { skillId: string }) {
  const { skills } = useSkills();
  const skill = skills.find((item) => item.id === skillId);
  // Der Schlüssel setzt die Felder zurück, wenn ein anderer Skill geöffnet wird.
  return skill ? <SkillEditorContent key={skill.id} skill={skill} /> : null;
}

function SkillEditorContent({ skill }: { skill: Skill }) {
  const { t } = useTranslation();
  const { layout, pop } = useSettingsNavigation();
  const removeSkill = useRemoveSkill(skill);

  return (
    <Box>
      {/* Mobil stehen Titel und „Zurück“ schon in der Kopfleiste. */}
      {layout === "desktop" && (
        <Button size="sm" variant="ghost" ms="-3" mb="3" onClick={pop}>
          <LuArrowLeft aria-hidden /> {t("settings_back")}
        </Button>
      )}

      <SettingsGroup footer={<SkillSizeHint skill={skill} />} variant="fields">
        <SkillNameField skill={skill} />
        <SkillDescriptionField skill={skill} />
        <SkillInstructionsField skill={skill} />
      </SettingsGroup>

      <SettingsGroup>
        <SettingsActionRow
          onClick={() => {
            downloadTextFile(
              `${skill.name}.md`,
              serializeSkillMd(skill),
              "text/markdown",
            );
          }}
          data-testid="SkillExportBtn"
        >
          {t("settings_gpt_export_file")}
        </SettingsActionRow>
        <SettingsActionRow
          tone="red"
          onClick={() => {
            if (removeSkill()) pop();
          }}
          data-testid="SkillDeleteBtn"
        >
          {t("settings_skill_delete")}
        </SettingsActionRow>
      </SettingsGroup>
    </Box>
  );
}

/** Fragt nach und nennt betroffene GPTs; gibt true zurück, wenn gelöscht wurde. */
function useRemoveSkill(skill: Skill) {
  const { t } = useTranslation();
  const { removeSkill } = useSkills();
  const { customGpts } = useCustomGpts();

  return () => {
    const gptNames = gptsUsingSkill(customGpts, skill.id).map(
      (customGpt) => customGpt.name || t("custom_gpt_default_name"),
    );
    const message =
      gptNames.length > 0
        ? t("settings_skill_delete_confirm_used", {
            name: skill.name,
            gpts: gptNames.join(", "),
          })
        : t("settings_skill_delete_confirm", { name: skill.name });
    if (!window.confirm(message)) return false;
    removeSkill(skill.id);
    return true;
  };
}

/** Größe des Skills, rot ab der Obergrenze. */
function SkillSizeHint({ skill }: { skill: Skill }) {
  const { t, i18n } = useTranslation();
  const size = skillSize(skill);
  const kilobytes = (size / 1024).toLocaleString(i18n.language, {
    maximumFractionDigits: 1,
  });

  return (
    <Text as="span" color={size > SKILL_MAX_BYTES ? "fg.error" : undefined}>
      {t("settings_skill_size", {
        size: kilobytes,
        max: SKILL_MAX_BYTES / 1024,
      })}
    </Text>
  );
}
