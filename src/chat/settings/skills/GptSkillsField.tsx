import React, { useState } from "react";
import { Button, Field, HStack, Stack, Text } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { LuPlus, LuSparkles } from "react-icons/lu";
import { Checkbox } from "../../../components/ui/checkbox";
import { Switch } from "../../../components/ui/switch";
import type { CustomGptFieldProps } from "../../customGptEditorTypes";
import { useSkills } from "../../hooks";
import { isUsableSkill } from "../../utils/skills";
import { useSettingsNavigation } from "../SettingsNavigationContext";
import { SkillGenerateDialog } from "./SkillGenerateDialog";

/** Legt fest, welche Skills ein GPT laden darf: keine, alle oder ausgewählte. */
export function GptSkillsField({
  customGpt,
  updateCustomGpt,
}: CustomGptFieldProps) {
  const { t } = useTranslation();
  const { push } = useSettingsNavigation();
  const { skills, addSkill } = useSkills();
  const selection = customGpt.skills;
  const [generateOpen, setGenerateOpen] = useState(false);

  const setSelection = (next: typeof selection) => {
    updateCustomGpt(customGpt.id, { skills: next });
  };

  return (
    <Stack gap="3">
      <Field.Root>
        <Switch
          checked={selection !== undefined}
          onCheckedChange={(event) => {
            setSelection(event.checked ? "all" : undefined);
          }}
          data-testid="GptSkillsSwitch"
        >
          {t("settings_gpt_skills")}
        </Switch>
        <Field.HelperText>{t("settings_gpt_skills_help")}</Field.HelperText>
      </Field.Root>
      {selection !== undefined && (
        <Stack gap="3" paddingInlineStart="2" align="flex-start">
          {(skills.length > 0 || selection !== "all") && (
            <Switch
              size="sm"
              checked={selection !== "all"}
              onCheckedChange={(event) => {
                // Zuerst sind alle angehakt, damit sich noch nichts ändert.
                setSelection(
                  event.checked ? skills.map((skill) => skill.id) : "all",
                );
              }}
              data-testid="GptSkillsLimitSwitch"
            >
              {t("settings_gpt_skills_limit")}
            </Switch>
          )}
          {selection !== "all" && (
            <SkillCheckboxes selectedIds={selection} onChange={setSelection} />
          )}
          <HStack gap="1" wrap="wrap" ms="-2">
            <Button
              size="xs"
              variant="ghost"
              onClick={() => {
                // Der neue Skill ist gleich für dieses GPT aktiviert.
                const skillId = addSkill({ gptId: customGpt.id });
                push({ kind: "skill", skillId });
              }}
              data-testid="GptSkillAddBtn"
            >
              <LuPlus aria-hidden /> {t("settings_gpt_skills_new")}
            </Button>
            <Button
              size="xs"
              variant="ghost"
              onClick={() => {
                setGenerateOpen(true);
              }}
              data-testid="SkillGenerateBtn"
            >
              <LuSparkles aria-hidden /> {t("settings_skill_generate")}
            </Button>
          </HStack>
          <SkillGenerateDialog
            gptId={customGpt.id}
            open={generateOpen}
            onOpenChange={setGenerateOpen}
          />
        </Stack>
      )}
    </Stack>
  );
}

interface SkillCheckboxesProps {
  selectedIds: string[];
  onChange: React.Dispatch<string[]>;
}

/** Alle Skills der Bibliothek zum Anhaken, dazu nicht mehr vorhandene. */
function SkillCheckboxes({ selectedIds, onChange }: SkillCheckboxesProps) {
  const { t } = useTranslation();
  const { skills } = useSkills();
  // Bleiben sichtbar, damit man sie abwählen kann.
  const missingIds = selectedIds.filter(
    (id) => !skills.some((skill) => skill.id === id),
  );

  const toggle = (id: string, checked: boolean) => {
    const otherIds = selectedIds.filter((selectedId) => selectedId !== id);
    onChange(checked ? [...otherIds, id] : otherIds);
  };

  return (
    <Stack gap="2" role="group" aria-label={t("settings_gpt_skills_limit")}>
      {skills.map((skill) => (
        <Checkbox
          key={skill.id}
          checked={selectedIds.includes(skill.id)}
          onCheckedChange={(event) => {
            toggle(skill.id, event.checked === true);
          }}
          data-testid="GptSkillCheckbox"
        >
          {skill.name}
          {!isUsableSkill(skill) && (
            <Text as="span" color="orange.fg" fontSize="xs">
              {" "}
              ({t("settings_skill_incomplete")})
            </Text>
          )}
        </Checkbox>
      ))}
      {missingIds.map((id) => (
        <Checkbox
          key={id}
          checked
          onCheckedChange={() => {
            toggle(id, false);
          }}
          data-testid="GptMissingSkill"
        >
          <Text as="span" color="fg.muted" textDecoration="line-through">
            Skill
          </Text>{" "}
          <Text as="span" color="fg.muted" fontSize="xs">
            ({t("custom_gpt_not_available")})
          </Text>
        </Checkbox>
      ))}
    </Stack>
  );
}
