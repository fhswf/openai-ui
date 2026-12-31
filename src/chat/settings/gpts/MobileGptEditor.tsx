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
import { GptSkillsField } from "../skills/GptSkillsField";
import { type GptActions, useGptActions } from "./useGptActions";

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
  const { updateCustomGpt } = useCustomGpts();
  const actions = useGptActions(customGpt);
  const fieldProps = { customGpt, updateCustomGpt };
  const update = (change: Partial<CustomGpt>) => {
    updateCustomGpt(customGpt.id, change);
  };

  return (
    <>
      <Flex justify="center" mb="6">
        <CustomGptIcon customGpt={customGpt} size="xl" />
      </Flex>

      <MobileGptGeneralGroup customGpt={customGpt} />

      <SettingsGroup
        title={t("settings_gpt_section_instructions")}
        footer={t("settings_gpt_instructions_footer")}
      >
        <FieldCell>
          <CustomGptPromptField {...fieldProps} />
        </FieldCell>
        <GptSwitchRow
          label={t("custom_gpt_bot_starts")}
          description={t("settings_gpt_bot_starts_short")}
          checked={customGpt.botStarts ?? false}
          onChange={(checked) => {
            update({ botStarts: checked });
          }}
        />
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
        <FieldCell>
          <GptSkillsField {...fieldProps} />
        </FieldCell>
      </SettingsGroup>

      <MobileGptShareGroup customGpt={customGpt} actions={actions} />
      <MobileGptActionRows actions={actions} />

      <MobileGptDeleteGroup actions={actions} />

      <CustomGptShareDialog
        customGpt={customGpt}
        getExportData={actions.getExportData}
        exportGpt={actions.exportGpt}
        open={actions.shareOpen}
        onOpenChange={actions.setShareOpen}
      />
    </>
  );
}

interface GptSwitchRowProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: React.Dispatch<boolean>;
  testId?: string;
}

/** Zeile mit Schalter rechts, z. B. „Favorit“. */
function GptSwitchRow({
  label,
  description,
  checked,
  onChange,
  testId,
}: GptSwitchRowProps) {
  return (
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
}

/** Name, Aussehen und Favorit. */
function MobileGptGeneralGroup({ customGpt }: { customGpt: CustomGpt }) {
  const { t } = useTranslation();
  const { updateCustomGpt } = useCustomGpts();
  const fieldProps = { customGpt, updateCustomGpt };
  const update = (change: Partial<CustomGpt>) => {
    updateCustomGpt(customGpt.id, change);
  };

  return (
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
      <GptSwitchRow
        label={t("custom_gpt_favorite")}
        description={t("settings_gpt_favorite_desc")}
        checked={customGpt.favorite ?? false}
        onChange={(checked) => {
          update({ favorite: checked || undefined });
        }}
        testId="CustomGptFavoriteBtn"
      />
    </SettingsGroup>
  );
}

interface MobileGptPartProps {
  customGpt: CustomGpt;
  actions: GptActions;
}

function MobileGptShareGroup({ customGpt, actions }: MobileGptPartProps) {
  const { t } = useTranslation();
  const { updateCustomGpt } = useCustomGpts();
  const fieldProps = { customGpt, updateCustomGpt };

  return (
    <SettingsGroup
      title={t("settings_gpt_section_share")}
      footer={t("settings_gpt_share_footer")}
    >
      <GptSwitchRow
        label={t("custom_gpt_default_share")}
        description={t("settings_gpt_default_share_short")}
        checked={actions.isDefault}
        onChange={actions.setDefault}
        testId="CustomGptDefaultShareBtn"
      />
      <FieldCell>
        <CustomGptSharePurposeField {...fieldProps} />
      </FieldCell>
      <FieldCell>
        <CustomGptShareTitleField {...fieldProps} />
      </FieldCell>
    </SettingsGroup>
  );
}

/** Teilen-Link, Export, Duplizieren und Verschieben als Zeilen. */
function MobileGptActionRows({ actions }: { actions: GptActions }) {
  const { t } = useTranslation();

  return (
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
  );
}

/** Löschen steht als einzelne rote Zeile ganz unten. */
function MobileGptDeleteGroup({ actions }: { actions: GptActions }) {
  const { t } = useTranslation();
  const { pop } = useSettingsNavigation();

  return (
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
