import React from "react";
import { Box, Flex } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { Switch } from "../../../components/ui/switch";
import type { CustomGpt } from "../../context/types";
import { CustomGptAppearanceField } from "../../CustomGptAppearanceField";
import { CustomGptIcon } from "../../CustomGptIcon";
import { CustomGptKnowledgeField } from "../../CustomGptKnowledgeField";
import {
  CustomGptModelField,
  CustomGptReasoningField,
  useSupportsReasoning,
} from "../../CustomGptModelFields";
import type { CustomGptFieldProps } from "../../customGptEditorTypes";
import { CustomGptShareDialog } from "../../CustomGptShareDialog";
import {
  CustomGptPromptField,
  CustomGptSharePurposeField,
  CustomGptShareTitleField,
} from "../../CustomGptTextFields";
import { CustomGptToolsField } from "../../CustomGptToolsField";
import { useCustomGpts } from "../../hooks";
import { CUSTOM_GPT_NAME_MAX_LENGTH } from "../../utils/customGpts";
import { useSettingsNavigation } from "../SettingsNavigationContext";
import {
  SettingRow,
  SettingsActionRow,
  SettingsField,
  SettingsGroup,
  SettingsInput,
} from "../SettingsRows";
import { useGptActions } from "./useGptActions";

/** Mobile GPT-Seite: alle Felder direkt in iOS-artigen Gruppen, ohne Unterseiten. */
export function MobileGptEditor({ gptId }: { gptId: string }) {
  const { customGpts } = useCustomGpts();
  const customGpt = customGpts.find((gpt) => gpt.id === gptId);
  return customGpt ? <MobileGptEditorContent customGpt={customGpt} /> : null;
}

/** Innenabstand für eine vorhandene Feld-Komponente in der weißen Karte. */
function FieldCell({ children }: { children: React.ReactNode }) {
  return (
    <Box px="4" py="3">
      {children}
    </Box>
  );
}

function MobileGptEditorContent({ customGpt }: { customGpt: CustomGpt }) {
  const { t } = useTranslation();
  const { pop } = useSettingsNavigation();
  const { updateCustomGpt } = useCustomGpts();
  const actions = useGptActions(customGpt);
  const fieldProps = { customGpt, updateCustomGpt };
  const update = (change: Partial<CustomGpt>) => {
    updateCustomGpt(customGpt.id, change);
  };

  const toggle = (
    label: string,
    description: string,
    checked: boolean,
    onChange: (checked: boolean) => void,
    testId?: string,
  ) => (
    <SettingRow
      label={label}
      description={description}
      control={
        <Switch
          colorPalette="blue"
          checked={checked}
          onCheckedChange={(event) => {
            onChange(event.checked);
          }}
          inputProps={{ "aria-label": label }}
          data-testid={testId}
        />
      }
    />
  );

  return (
    <>
      <Flex justify="center" mb="6">
        <CustomGptIcon customGpt={customGpt} size="xl" />
      </Flex>

      <SettingsGroup title={t("settings_gpt_section_general")}>
        <SettingsField label={t("custom_gpt_name")}>
          <SettingsInput
            maxLength={CUSTOM_GPT_NAME_MAX_LENGTH}
            value={customGpt.name}
            onChange={(event) => {
              update({ name: event.target.value });
            }}
          />
        </SettingsField>
        <FieldCell>
          <CustomGptAppearanceField {...fieldProps} />
        </FieldCell>
        {toggle(
          t("custom_gpt_favorite"),
          t("settings_gpt_favorite_desc"),
          customGpt.favorite ?? false,
          (checked) => {
            update({ favorite: checked || undefined });
          },
          "CustomGptFavoriteBtn",
        )}
      </SettingsGroup>

      <SettingsGroup
        title={t("settings_gpt_section_instructions")}
        footer={t("settings_gpt_instructions_footer")}
      >
        <FieldCell>
          <CustomGptPromptField {...fieldProps} />
        </FieldCell>
        {toggle(
          t("custom_gpt_bot_starts"),
          t("settings_gpt_bot_starts_short"),
          customGpt.botStarts ?? false,
          (checked) => {
            update({ botStarts: checked });
          },
        )}
      </SettingsGroup>

      <SettingsGroup
        title={t("settings_gpt_section_model")}
        footer={t("settings_gpt_model_footer")}
      >
        <FieldCell>
          <CustomGptModelField {...fieldProps} />
        </FieldCell>
        <ReasoningCell {...fieldProps} />
      </SettingsGroup>

      <SettingsGroup
        title={t("settings_gpt_section_tools")}
        footer={t("settings_gpt_tools_footer")}
      >
        <FieldCell>
          <CustomGptToolsField {...fieldProps} />
        </FieldCell>
        {/* Enthält auch „Nur aus dem Wissen“, sobald eigene Sammlungen gewählt sind. */}
        <FieldCell>
          <CustomGptKnowledgeField {...fieldProps} />
        </FieldCell>
      </SettingsGroup>

      <SettingsGroup
        title={t("settings_gpt_section_share")}
        footer={t("settings_gpt_share_footer")}
      >
        {toggle(
          t("custom_gpt_default_share"),
          t("settings_gpt_default_share_short"),
          actions.isDefault,
          actions.setDefault,
          "CustomGptDefaultShareBtn",
        )}
        <FieldCell>
          <CustomGptSharePurposeField {...fieldProps} />
        </FieldCell>
        <FieldCell>
          <CustomGptShareTitleField {...fieldProps} />
        </FieldCell>
      </SettingsGroup>

      <SettingsGroup footer={t("settings_gpt_share_link_footer")}>
        <SettingsActionRow
          onClick={() => {
            actions.setShareOpen(true);
          }}
          data-testid="CustomGptShareLinkBtn"
        >
          {t("custom_gpt_share_link")}
        </SettingsActionRow>
        <SettingsActionRow
          onClick={actions.exportGpt}
          data-testid="CustomGptExportBtn"
        >
          {t("settings_gpt_export_file")}
        </SettingsActionRow>
        <SettingsActionRow
          onClick={actions.duplicate}
          data-testid="CustomGptDuplicateBtn"
        >
          {t("custom_gpt_duplicate")}
        </SettingsActionRow>
        <SettingsActionRow
          disabled={actions.isFirst}
          onClick={actions.moveUp}
          data-testid="CustomGptMoveUpBtn"
        >
          {t("settings_gpt_move_up_long")}
        </SettingsActionRow>
        <SettingsActionRow
          disabled={actions.isLast}
          onClick={actions.moveDown}
          data-testid="CustomGptMoveDownBtn"
        >
          {t("settings_gpt_move_down_long")}
        </SettingsActionRow>
      </SettingsGroup>

      <SettingsGroup>
        <SettingsActionRow
          tone="red"
          onClick={() => {
            if (actions.remove()) pop();
          }}
          data-testid="CustomGptDeleteBtn"
        >
          {t("settings_gpt_delete_long")}
        </SettingsActionRow>
      </SettingsGroup>

      <CustomGptShareDialog
        customGpt={customGpt}
        getExportData={actions.getExportData}
        open={actions.shareOpen}
        onOpenChange={actions.setShareOpen}
      />
    </>
  );
}

/** Reasoning-Feld mit Innenabstand – samt Trennlinie weg, wenn das Modell es nicht kann. */
function ReasoningCell(props: CustomGptFieldProps) {
  const supported = useSupportsReasoning(props.customGpt);
  return supported ? (
    <FieldCell>
      <CustomGptReasoningField {...props} />
    </FieldCell>
  ) : null;
}
