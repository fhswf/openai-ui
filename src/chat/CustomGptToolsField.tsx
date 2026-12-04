import React from "react";
import { Field, Stack, Text } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { Switch } from "../components/ui/switch";
import { Checkbox } from "../components/ui/checkbox";
import { useGlobal } from "./context";
import { FILE_SEARCH_TOOL_PREFIX } from "./utils/fileSearch";
import type { CustomGptFieldProps } from "./customGptEditorTypes";

/** Document collections are chosen in the knowledge field, not here. */
const isRegularTool = (key: string) => !key.startsWith(FILE_SEARCH_TOOL_PREFIX);

export function CustomGptToolsField({
  customGpt,
  updateCustomGpt,
}: CustomGptFieldProps) {
  const { t } = useTranslation();
  const { options } = useGlobal();
  const availableTools =
    options.openai.tools instanceof Map
      ? [...options.openai.tools.keys()].filter(isRegularTool)
      : [];
  const gptTools = customGpt.tools;
  // Tools the GPT still lists although they were deleted; shown so they can
  // be unchecked.
  const missingTools = (gptTools ?? []).filter(
    (key) => isRegularTool(key) && !availableTools.includes(key),
  );

  const setOwnTools = (enabled: boolean) => {
    updateCustomGpt(customGpt.id, {
      tools: enabled
        ? [...options.openai.toolsEnabled].filter(isRegularTool)
        : undefined,
    });
  };

  const toggleTool = (key: string, checked: boolean) => {
    const current = gptTools ?? [];
    updateCustomGpt(customGpt.id, {
      tools: checked
        ? [...current, key]
        : current.filter((tool) => tool !== key),
    });
  };

  return (
    <Stack gap="2">
      <Field.Root>
        <Switch
          checked={gptTools !== undefined}
          onCheckedChange={(event) => {
            setOwnTools(event.checked);
          }}
        >
          {t("custom_gpt_own_tools")}
        </Switch>
        <Field.HelperText>{t("custom_gpt_own_tools_help")}</Field.HelperText>
      </Field.Root>
      {gptTools && (
        <Stack
          gap="2"
          paddingInlineStart="2"
          role="group"
          aria-label={t("custom_gpt_own_tools")}
        >
          {availableTools.map((key) => (
            <Checkbox
              key={key}
              checked={gptTools.includes(key)}
              onCheckedChange={(event) => {
                toggleTool(key, event.checked === true);
              }}
            >
              {key}
            </Checkbox>
          ))}
          {missingTools.map((key) => (
            <Checkbox
              key={key}
              checked
              onCheckedChange={(event) => {
                toggleTool(key, event.checked === true);
              }}
              data-testid="CustomGptMissingTool"
            >
              <Text as="span" color="fg.muted" textDecoration="line-through">
                {key}
              </Text>{" "}
              <Text as="span" color="fg.muted" fontSize="xs">
                ({t("custom_gpt_not_available")})
              </Text>
            </Checkbox>
          ))}
        </Stack>
      )}
    </Stack>
  );
}
