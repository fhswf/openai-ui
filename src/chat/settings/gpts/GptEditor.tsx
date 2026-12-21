import React from "react";
import { Box, Button, Heading, HStack } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import {
  LuArrowLeft,
  LuCopy,
  LuDownload,
  LuLink,
  LuStar,
  LuTrash2,
} from "react-icons/lu";
import { Switch } from "../../../components/ui/switch";
import type { CustomGpt } from "../../context/types";
import { CustomGptAppearanceField } from "../../CustomGptAppearanceField";
import { CustomGptIcon } from "../../CustomGptIcon";
import { CustomGptKnowledgeField } from "../../CustomGptKnowledgeField";
import {
  CustomGptModelField,
  CustomGptReasoningField,
} from "../../CustomGptModelFields";
import { CustomGptShareDialog } from "../../CustomGptShareDialog";
import {
  CustomGptNameField,
  CustomGptPromptField,
  CustomGptSharePurposeField,
  CustomGptShareTitleField,
} from "../../CustomGptTextFields";
import { CustomGptToolsField } from "../../CustomGptToolsField";
import { useCustomGpts } from "../../hooks";
import { useSettingsNavigation } from "../SettingsNavigationContext";
import { SettingRow, SettingsGroup } from "../SettingsRows";
import { GptSkillsField } from "../skills/GptSkillsField";
import { type GptActions, useGptActions } from "./useGptActions";

/** Desktop: Bearbeiten-Ansicht eines GPTs (mobil: MobileGptEditor). Ist es gelöscht, zeigt sie nichts. */
export function GptEditor({ gptId }: { gptId: string }) {
  const { customGpts } = useCustomGpts();
  const customGpt = customGpts.find((gpt) => gpt.id === gptId);
  return customGpt ? <GptEditorContent customGpt={customGpt} /> : null;
}

function GptEditorContent({ customGpt }: { customGpt: CustomGpt }) {
  const { t } = useTranslation();
  const { pop } = useSettingsNavigation();
  const { updateCustomGpt } = useCustomGpts();
  const actions = useGptActions(customGpt);
  const fieldProps = { customGpt, updateCustomGpt };

  return (
    <Box>
      <Button size="sm" variant="ghost" ms="-3" mb="3" onClick={pop}>
        <LuArrowLeft aria-hidden /> {t("settings_gpt_back")}
      </Button>

      <HStack gap="3" wrap="wrap" mb="2">
        <CustomGptIcon customGpt={customGpt} size="lg" />
        <Heading as="h2" size="lg" flex="1" minW="10rem" truncate>
          {actions.name}
        </Heading>
        <GptEditorActions customGpt={customGpt} actions={actions} />
      </HStack>

      <SettingsGroup
        title={t("settings_gpt_section_appearance")}
        variant="fields"
      >
        <CustomGptNameField {...fieldProps} />
        <CustomGptAppearanceField {...fieldProps} />
      </SettingsGroup>

      <SettingsGroup
        title={t("settings_gpt_section_instructions")}
        variant="fields"
      >
        <CustomGptPromptField {...fieldProps} />
        <SettingRow
          label={t("custom_gpt_bot_starts")}
          description={t("custom_gpt_bot_starts_help")}
          control={
            <Switch
              colorPalette="blue"
              checked={customGpt.botStarts ?? false}
              onCheckedChange={(event) => {
                updateCustomGpt(customGpt.id, { botStarts: event.checked });
              }}
              inputProps={{ "aria-label": t("custom_gpt_bot_starts") }}
            />
          }
        />
      </SettingsGroup>

      <SettingsGroup title={t("settings_gpt_section_model")} variant="fields">
        <CustomGptModelField {...fieldProps} />
        <CustomGptReasoningField {...fieldProps} />
      </SettingsGroup>

      <SettingsGroup title={t("settings_gpt_section_tools")} variant="fields">
        <CustomGptToolsField {...fieldProps} />
        <CustomGptKnowledgeField {...fieldProps} />
        <GptSkillsField {...fieldProps} />
      </SettingsGroup>

      <GptShareSettings customGpt={customGpt} actions={actions} />

      <CustomGptShareDialog
        customGpt={customGpt}
        getExportData={actions.getExportData}
        exportGpt={actions.exportGpt}
        open={actions.shareOpen}
        onOpenChange={actions.setShareOpen}
      />
    </Box>
  );
}

interface GptEditorPartProps {
  customGpt: CustomGpt;
  actions: GptActions;
}

/** Knopfleiste neben dem Namen: Favorit, Teilen, Export, Duplizieren, Löschen. */
function GptEditorActions({ customGpt, actions }: GptEditorPartProps) {
  const { t } = useTranslation();
  const { pop } = useSettingsNavigation();

  return (
    <HStack gap="2" wrap="wrap">
      <GptFavoriteButton customGpt={customGpt} actions={actions} />
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          actions.setShareOpen(true);
        }}
        data-testid="CustomGptShareLinkBtn"
      >
        <LuLink aria-hidden /> {t("custom_gpt_share_link")}
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={actions.exportGpt}
        data-testid="CustomGptExportBtn"
      >
        <LuDownload aria-hidden /> {t("custom_gpt_export")}
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={actions.duplicate}
        data-testid="CustomGptDuplicateBtn"
      >
        <LuCopy aria-hidden /> {t("custom_gpt_duplicate")}
      </Button>
      <Button
        size="sm"
        variant="outline"
        colorPalette="red"
        onClick={() => {
          if (actions.remove()) pop();
        }}
        data-testid="CustomGptDeleteBtn"
      >
        <LuTrash2 aria-hidden /> {t("settings_gpt_delete")}
      </Button>
    </HStack>
  );
}

function GptFavoriteButton({ customGpt, actions }: GptEditorPartProps) {
  const { t } = useTranslation();

  return (
    <Button
      size="sm"
      variant={customGpt.favorite ? "subtle" : "outline"}
      colorPalette={customGpt.favorite ? "yellow" : undefined}
      aria-pressed={customGpt.favorite ?? false}
      onClick={actions.toggleFavorite}
      data-testid="CustomGptFavoriteBtn"
    >
      <LuStar aria-hidden fill={customGpt.favorite ? "currentColor" : "none"} />
      {t("custom_gpt_favorite")}
    </Button>
  );
}

/** Standard zum Teilen sowie Zweck und Titel für geteilte Links. */
function GptShareSettings({ customGpt, actions }: GptEditorPartProps) {
  const { t } = useTranslation();
  const { updateCustomGpt } = useCustomGpts();
  const fieldProps = { customGpt, updateCustomGpt };

  return (
    <SettingsGroup title={t("settings_gpt_section_share")} variant="fields">
      <SettingRow
        label={t("custom_gpt_default_share")}
        description={t("settings_gpt_default_share_desc")}
        control={
          <Switch
            colorPalette="blue"
            checked={actions.isDefault}
            onCheckedChange={(event) => {
              actions.setDefault(event.checked);
            }}
            inputProps={{ "aria-label": t("custom_gpt_default_share") }}
            data-testid="CustomGptDefaultShareBtn"
          />
        }
      />
      <CustomGptSharePurposeField {...fieldProps} />
      <CustomGptShareTitleField {...fieldProps} />
    </SettingsGroup>
  );
}
