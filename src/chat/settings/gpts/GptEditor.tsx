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
import { useGptActions } from "./useGptActions";

/** Bearbeiten-Ansicht eines GPTs. Ist es gelöscht, zeigt sie nichts. */
export function GptEditor({ gptId }: { gptId: string }) {
  const { customGpts } = useCustomGpts();
  const customGpt = customGpts.find((gpt) => gpt.id === gptId);
  return customGpt ? <GptEditorContent customGpt={customGpt} /> : null;
}

function GptEditorContent({ customGpt }: { customGpt: CustomGpt }) {
  const { t } = useTranslation();
  const { layout, pop } = useSettingsNavigation();
  const mobile = layout === "mobile";
  const { updateCustomGpt } = useCustomGpts();
  const actions = useGptActions(customGpt);
  const fieldProps = { customGpt, updateCustomGpt };

  // Mobil sitzen die Felder in Karten und brauchen eigenen Innenabstand.
  // (Schritt 9 ersetzt die mobile Ansicht durch Unterseiten.)
  const field = (content: React.ReactNode) =>
    mobile ? (
      <Box px="4" py="3">
        {content}
      </Box>
    ) : (
      content
    );

  return (
    <Box>
      {!mobile && (
        <Button size="sm" variant="ghost" ms="-3" mb="3" onClick={pop}>
          <LuArrowLeft aria-hidden /> {t("settings_gpt_back")}
        </Button>
      )}

      <HStack gap="3" wrap="wrap" mb="2">
        <CustomGptIcon customGpt={customGpt} size="lg" />
        <Heading as="h2" size="lg" flex="1" minW="10rem" truncate>
          {actions.name}
        </Heading>
        <HStack gap="2" wrap="wrap">
          <Button
            size="sm"
            variant={customGpt.favorite ? "subtle" : "outline"}
            colorPalette={customGpt.favorite ? "yellow" : undefined}
            aria-pressed={customGpt.favorite ?? false}
            onClick={actions.toggleFavorite}
            data-testid="CustomGptFavoriteBtn"
          >
            <LuStar
              aria-hidden
              fill={customGpt.favorite ? "currentColor" : "none"}
            />
            {t("custom_gpt_favorite")}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => actions.setShareOpen(true)}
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
      </HStack>

      <SettingsGroup title={t("settings_gpt_section_appearance")} variant="fields">
        {field(<CustomGptNameField {...fieldProps} />)}
        {field(<CustomGptAppearanceField {...fieldProps} />)}
      </SettingsGroup>

      <SettingsGroup
        title={t("settings_gpt_section_instructions")}
        variant="fields"
      >
        {field(<CustomGptPromptField {...fieldProps} />)}
        <SettingRow
          label={t("custom_gpt_bot_starts")}
          description={t("custom_gpt_bot_starts_help")}
          control={
            <Switch
              colorPalette="blue"
              checked={customGpt.botStarts ?? false}
              onCheckedChange={(event) =>
                updateCustomGpt(customGpt.id, { botStarts: event.checked })
              }
              inputProps={{ "aria-label": t("custom_gpt_bot_starts") }}
            />
          }
        />
      </SettingsGroup>

      <SettingsGroup title={t("settings_gpt_section_model")} variant="fields">
        {field(<CustomGptModelField {...fieldProps} />)}
        {field(<CustomGptReasoningField {...fieldProps} />)}
      </SettingsGroup>

      <SettingsGroup title={t("settings_gpt_section_tools")} variant="fields">
        {field(<CustomGptToolsField {...fieldProps} />)}
        {field(<CustomGptKnowledgeField {...fieldProps} />)}
      </SettingsGroup>

      <SettingsGroup title={t("settings_gpt_section_share")} variant="fields">
        <SettingRow
          label={t("custom_gpt_default_share")}
          description={t("settings_gpt_default_share_desc")}
          control={
            <Switch
              colorPalette="blue"
              checked={actions.isDefault}
              onCheckedChange={(event) => actions.setDefault(event.checked)}
              inputProps={{ "aria-label": t("custom_gpt_default_share") }}
              data-testid="CustomGptDefaultShareBtn"
            />
          }
        />
        {field(<CustomGptSharePurposeField {...fieldProps} />)}
        {field(<CustomGptShareTitleField {...fieldProps} />)}
      </SettingsGroup>

      <CustomGptShareDialog
        customGpt={customGpt}
        getExportData={actions.getExportData}
        open={actions.shareOpen}
        onOpenChange={actions.setShareOpen}
      />
    </Box>
  );
}
