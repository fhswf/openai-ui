import React from "react";
import { Field, Input, Textarea } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { Switch } from "../components/ui/switch";
import { CUSTOM_GPT_NAME_MAX_LENGTH } from "./utils/customGpts";
import type { CustomGptFieldProps } from "./customGptEditorTypes";

export function CustomGptNameField({
  customGpt,
  updateCustomGpt,
}: CustomGptFieldProps) {
  const { t } = useTranslation();
  return (
    <Field.Root>
      <Field.Label>{t("custom_gpt_name")}</Field.Label>
      <Input
        maxLength={CUSTOM_GPT_NAME_MAX_LENGTH}
        value={customGpt.name}
        onChange={(event) => {
          updateCustomGpt(customGpt.id, { name: event.target.value });
        }}
      />
    </Field.Root>
  );
}

export function CustomGptPromptField({
  customGpt,
  updateCustomGpt,
}: CustomGptFieldProps) {
  const { t } = useTranslation();
  return (
    <Field.Root>
      <Field.Label>{t("custom_gpt_system_prompt")}</Field.Label>
      <Textarea
        minH="10rem"
        resize="vertical"
        value={customGpt.systemPrompt}
        onChange={(event) => {
          updateCustomGpt(customGpt.id, { systemPrompt: event.target.value });
        }}
      />
      <Field.HelperText>{t("custom_gpt_system_prompt_help")}</Field.HelperText>
    </Field.Root>
  );
}

export function CustomGptSharePurposeField({
  customGpt,
  updateCustomGpt,
}: CustomGptFieldProps) {
  const { t } = useTranslation();
  return (
    <Field.Root>
      <Field.Label>{t("custom_gpt_share_purpose")}</Field.Label>
      <Textarea
        resize="vertical"
        value={customGpt.sharePurpose ?? ""}
        onChange={(event) => {
          updateCustomGpt(customGpt.id, { sharePurpose: event.target.value });
        }}
      />
      <Field.HelperText>{t("custom_gpt_share_purpose_help")}</Field.HelperText>
    </Field.Root>
  );
}

export function CustomGptShareTitleField({
  customGpt,
  updateCustomGpt,
}: CustomGptFieldProps) {
  const { t } = useTranslation();
  return (
    <Field.Root>
      <Field.Label>{t("custom_gpt_share_title")}</Field.Label>
      <Input
        value={customGpt.shareTitle ?? ""}
        onChange={(event) => {
          updateCustomGpt(customGpt.id, { shareTitle: event.target.value });
        }}
      />
      <Field.HelperText>{t("custom_gpt_share_title_help")}</Field.HelperText>
    </Field.Root>
  );
}

export function CustomGptBotStartsField({
  customGpt,
  updateCustomGpt,
}: CustomGptFieldProps) {
  const { t } = useTranslation();
  return (
    <Field.Root>
      <Switch
        checked={customGpt.botStarts ?? false}
        onCheckedChange={(event) => {
          updateCustomGpt(customGpt.id, { botStarts: event.checked });
        }}
      >
        {t("custom_gpt_bot_starts")}
      </Switch>
      <Field.HelperText>{t("custom_gpt_bot_starts_help")}</Field.HelperText>
    </Field.Root>
  );
}
