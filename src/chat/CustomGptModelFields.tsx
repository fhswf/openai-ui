import React from "react";
import { Field, NativeSelect } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { useGlobal } from "./context";
import {
  getModelOptions,
  reasoningEfforts,
  supportsReasoningEffort,
} from "./utils/options";
import { nonEmpty } from "./utils/text";
import type { CustomGptFieldProps } from "./customGptEditorTypes";

export function CustomGptModelField({
  customGpt,
  updateCustomGpt,
}: CustomGptFieldProps) {
  const { t } = useTranslation();
  const { options } = useGlobal();
  const modelOptions = getModelOptions(options.openai);
  const unavailableModel =
    customGpt.model &&
    !modelOptions.some((option) => option.value === customGpt.model)
      ? customGpt.model
      : undefined;
  return (
    <Field.Root>
      <Field.Label>{t("custom_gpt_model")}</Field.Label>
      <NativeSelect.Root>
        <NativeSelect.Field
          value={customGpt.model ?? ""}
          onChange={(event) => {
            updateCustomGpt(customGpt.id, {
              model: nonEmpty(event.target.value),
            });
          }}
        >
          <option value="">
            {t("custom_gpt_use_global", { value: options.openai.model })}
          </option>
          {modelOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
          {unavailableModel && (
            <option value={unavailableModel}>
              {unavailableModel} ({t("custom_gpt_not_available")})
            </option>
          )}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
      <Field.HelperText>
        {unavailableModel
          ? t("custom_gpt_warning_model_unavailable", {
              model: unavailableModel,
            })
          : t("custom_gpt_model_help")}
      </Field.HelperText>
    </Field.Root>
  );
}

/** Whether the GPT's model (or the global one it falls back to) supports reasoning. */
export function useSupportsReasoning(customGpt: CustomGptFieldProps["customGpt"]) {
  const { options } = useGlobal();
  return supportsReasoningEffort(
    nonEmpty(customGpt.model) ?? options.openai.model,
  );
}

export function CustomGptReasoningField({
  customGpt,
  updateCustomGpt,
}: CustomGptFieldProps) {
  const { t } = useTranslation();
  const { options } = useGlobal();
  const supported = useSupportsReasoning(customGpt);
  if (!supported) {
    return null;
  }
  return (
    <Field.Root>
      <Field.Label>{t("custom_gpt_reasoning_effort")}</Field.Label>
      <NativeSelect.Root>
        <NativeSelect.Field
          value={customGpt.reasoningEffort ?? ""}
          onChange={(event) => {
            // "" (use the global setting) matches no effort and becomes undefined.
            updateCustomGpt(customGpt.id, {
              reasoningEffort: reasoningEfforts.find(
                (effort) => effort === event.target.value,
              ),
            });
          }}
        >
          <option value="">
            {t("custom_gpt_use_global", {
              value: t("reasoning_effort_" + options.openai.reasoningEffort),
            })}
          </option>
          {reasoningEfforts.map((effort) => (
            <option key={effort} value={effort}>
              {t("reasoning_effort_" + effort)}
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
    </Field.Root>
  );
}
