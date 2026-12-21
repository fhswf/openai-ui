import {
  Box,
  Button,
  HStack,
  Menu,
  Separator,
  Slider,
  Stack,
  Text,
} from "@chakra-ui/react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { LuChevronDown, LuInfo } from "react-icons/lu";
import { CustomGptIcon } from "./CustomGptIcon";
import type { CustomGpt, OpenAIOptions } from "./context/types";
import type { CustomGptWarning } from "./utils/customGptSettings";
import {
  getModelOptions,
  getNewerModelIds,
  groupModelOptions,
  reasoningEfforts,
  supportsReasoningEffort,
} from "./utils/options";
import type { ModelOption } from "./utils/options";

interface ModelSelectorProps {
  openai: OpenAIOptions;
  effort: OpenAIOptions["reasoningEffort"];
  // Callback argument labels document the public signature; they are type-only.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars, no-unused-vars
  onModelChange: (_model: string) => void;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars, no-unused-vars
  onEffortChange: (_effort: OpenAIOptions["reasoningEffort"]) => void;
  /** Name of the custom GPT whose settings are shown and edited, if any. */
  customGptName?: string;
  /** Fallbacks applied to the custom GPT's settings, shown as notes. */
  customGptWarnings?: CustomGptWarning[];
  /** Icon and color of the custom GPT shown in the trigger. */
  customGptAppearance?: Pick<CustomGpt, "icon" | "color">;
}

function getTriggerTitle(
  customGptName: string | undefined,
  model: string,
  newerModelHint: string | undefined,
  notes: string[],
): string | undefined {
  const parts = [
    customGptName ? `${customGptName} · ${model}` : undefined,
    newerModelHint,
    ...notes,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" – ") : undefined;
}

function getWarningText(t: TFunction, warning: CustomGptWarning): string {
  switch (warning.type) {
    case "model_unavailable":
      return t("custom_gpt_warning_model_unavailable", {
        model: warning.model,
      });
    case "tool_missing":
      return t("custom_gpt_warning_tool_missing", { tool: warning.tool });
    case "mcp_login_required":
      return t("custom_gpt_warning_mcp_login_required", {
        tool: warning.tool,
      });
    case "knowledge_missing":
      return t("custom_gpt_warning_knowledge_missing");
    case "skill_missing":
      return t("custom_gpt_warning_skill_missing");
  }
}

function GptNote({
  text,
  highlight = false,
}: {
  text: string;
  highlight?: boolean;
}) {
  return (
    <HStack gap="2" alignItems="flex-start">
      <Box
        as="span"
        flexShrink={0}
        marginBlockStart="0.5"
        color={highlight ? "blue.fg" : undefined}
      >
        <LuInfo aria-hidden="true" />
      </Box>
      <Text minW="0" wordBreak="break-word">
        {text}
      </Text>
    </HStack>
  );
}

export function ModelSelector({
  openai,
  effort,
  onModelChange,
  onEffortChange,
  customGptName,
  customGptWarnings = [],
  customGptAppearance = {},
}: ModelSelectorProps) {
  const { t } = useTranslation();
  const notes = customGptWarnings.map((warning) => getWarningText(t, warning));
  const hasNotes = notes.length > 0;
  const options = getModelOptions(openai);
  const groups = groupModelOptions(options);
  const newerModelAvailable = getNewerModelIds(options, openai.model).size > 0;
  const effortIndex = reasoningEfforts.indexOf(effort);
  const effortMarks = reasoningEfforts.map((option, value) => ({
    value,
    label: t("reasoning_effort_" + option),
  }));

  const renderModel = (item: ModelOption) => (
    <Menu.RadioItem key={item.value} value={item.value}>
      {item.label}
      <Menu.ItemIndicator />
    </Menu.RadioItem>
  );

  const renderReasoningSlider = () => {
    if (!supportsReasoningEffort(openai.model)) {
      return null;
    }

    return (
      <>
        <Separator />
        <Stack px="4" py="3" gap="2" data-tour="chat-reasoning-effort">
          <Slider.Root
            colorPalette="blue"
            size="sm"
            min={0}
            max={reasoningEfforts.length - 1}
            step={1}
            value={[effortIndex >= 0 ? effortIndex : 3]}
            onValueChange={(event) => {
              const nextEffort = reasoningEfforts[event.value[0]];
              onEffortChange(nextEffort);
            }}
          >
            <Slider.Label>
              {t("reasoning_effort_current", {
                effort: t("reasoning_effort_" + effort),
              })}
            </Slider.Label>
            <Slider.Control>
              <Slider.Track>
                <Slider.Range />
              </Slider.Track>
              <Slider.Thumbs />
              <Slider.Marks marks={effortMarks} />
            </Slider.Control>
          </Slider.Root>
        </Stack>
      </>
    );
  };

  return (
    <Menu.Root positioning={{ placement: "top-start" }}>
      <Menu.Trigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          maxW="50vw"
          minW="0"
          flexShrink={1}
          borderColor={newerModelAvailable ? "orange.500" : undefined}
          boxShadow={
            newerModelAvailable
              ? "0 0 0 1px var(--chakra-colors-orange-500)"
              : undefined
          }
          title={getTriggerTitle(
            customGptName,
            openai.model,
            newerModelAvailable ? t("newer_model_available") : undefined,
            notes,
          )}
          aria-label={
            customGptName
              ? t("custom_gpt_model_selector_label", {
                  name: customGptName,
                  model: openai.model,
                }) + (hasNotes ? ", " + t("custom_gpt_notes_available") : "")
              : t("model_options") + ": " + openai.model
          }
          data-newer-model-available={newerModelAvailable || undefined}
          data-testid="ModelSelectorTrigger"
          data-tour="chat-model-selector"
        >
          {customGptName ? (
            <>
              <CustomGptIcon customGpt={customGptAppearance} />
              <Text
                minW="0"
                maxW={{ base: "6rem", sm: "12rem" }}
                truncate
                data-testid="ModelSelectorGptName"
              >
                {customGptName}
              </Text>
              <Text color="fg.muted" flexShrink={0} whiteSpace="nowrap">
                · {openai.model}
              </Text>
              {hasNotes && (
                <Box
                  as="span"
                  boxSize="2"
                  flexShrink={0}
                  borderRadius="full"
                  bg="blue.solid"
                  aria-hidden="true"
                  data-testid="ModelSelectorGptNotesDot"
                />
              )}
            </>
          ) : (
            <Text
              maxW="28vw"
              overflow="hidden"
              textOverflow="ellipsis"
              whiteSpace="nowrap"
            >
              {openai.model}
            </Text>
          )}
          <LuChevronDown />
        </Button>
      </Menu.Trigger>
      <Menu.Positioner>
        <Menu.Content
          minW={{ base: "calc(100vw - 2rem)", sm: "24rem" }}
          maxW="calc(100vw - 2rem)"
          data-tour="chat-model-options"
        >
          {groups.length <= 1 ? (
            <Menu.RadioItemGroup
              value={openai.model}
              onValueChange={(event) => {
                onModelChange(event.value);
              }}
            >
              <Menu.ItemGroupLabel>{t("model_options")}</Menu.ItemGroupLabel>
              {options.map(renderModel)}
            </Menu.RadioItemGroup>
          ) : (
            groups.map(([group, items]) => (
              <Menu.RadioItemGroup
                key={group}
                value={openai.model}
                onValueChange={(event) => {
                  onModelChange(event.value);
                }}
              >
                <Menu.ItemGroupLabel>{group}</Menu.ItemGroupLabel>
                {items.map(renderModel)}
              </Menu.RadioItemGroup>
            ))
          )}
          {renderReasoningSlider()}
          {customGptName && (
            <>
              <Separator />
              <Stack
                px="4"
                py="2"
                gap="1.5"
                color="fg.muted"
                fontSize="xs"
                data-testid="ModelSelectorGptHint"
              >
                {notes.map((note) => (
                  <GptNote key={note} text={note} highlight />
                ))}
                <GptNote
                  text={t("custom_gpt_model_saved_hint", {
                    name: customGptName,
                  })}
                />
              </Stack>
            </>
          )}
        </Menu.Content>
      </Menu.Positioner>
    </Menu.Root>
  );
}
