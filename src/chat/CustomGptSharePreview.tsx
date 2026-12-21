import React from "react";
import { Box, Button, Dialog, HStack, Stack, Text } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import type { CustomGpt } from "./context/types";
import type { RedeemedCustomGpt } from "./service/customGptShare";
import type { SkillContent } from "./utils/skillMd";
import { CustomGptIcon } from "./CustomGptIcon";

function PreviewRow({ label, value }: { label: string; value: string }) {
  return (
    <HStack align="flex-start" gap="3">
      <Text fontSize="sm" color="fg.muted" minW="7rem">
        {label}
      </Text>
      <Text fontSize="sm" minW="0" wordBreak="break-word">
        {value}
      </Text>
    </HStack>
  );
}

/** Model, reasoning and tools; "default" where the GPT uses global settings. */
function PreviewSettings({ gpt }: { gpt: CustomGpt }) {
  const { t } = useTranslation();
  const defaultValue = t("custom_gpt_share_preview_default");
  let tools = defaultValue;
  if (gpt.tools !== undefined) {
    tools =
      gpt.tools.length > 0
        ? gpt.tools.join(", ")
        : t("custom_gpt_share_preview_no_tools");
  }
  return (
    <Stack gap="1.5">
      <PreviewRow
        label={t("custom_gpt_model")}
        value={gpt.model ?? defaultValue}
      />
      <PreviewRow
        label={t("custom_gpt_reasoning_effort")}
        value={
          gpt.reasoningEffort
            ? t(`reasoning_effort_${gpt.reasoningEffort}`)
            : defaultValue
        }
      />
      <PreviewRow label={t("custom_gpt_share_preview_tools")} value={tools} />
    </Stack>
  );
}

/** Skills act like a system prompt, so their full text can be checked first. */
function PreviewSkills({ skills }: { skills: SkillContent[] }) {
  const { t } = useTranslation();
  return (
    <Stack gap="2" data-testid="CustomGptPreviewSkills">
      <Text fontSize="sm" fontWeight="semibold">
        {t("custom_gpt_share_preview_skills")}
      </Text>
      {skills.map((skill, index) => (
        // Names are not unique in a file from someone else.
        <Box
          key={`${index}-${skill.name}`}
          borderWidth="1px"
          borderRadius="md"
          p="3"
          fontSize="sm"
        >
          <Text fontWeight="medium" wordBreak="break-word">
            {skill.name}
          </Text>
          <Text color="fg.muted" wordBreak="break-word">
            {skill.description}
          </Text>
          <Box as="details" mt="1">
            <Box as="summary" cursor="pointer">
              {t("custom_gpt_share_preview_skill_instructions")}
            </Box>
            <Text
              mt="2"
              maxH="16rem"
              overflowY="auto"
              whiteSpace="pre-wrap"
              wordBreak="break-word"
            >
              {skill.instructions}
            </Text>
          </Box>
        </Box>
      ))}
    </Stack>
  );
}

function PreviewBody({ preview }: { preview: RedeemedCustomGpt }) {
  const { t } = useTranslation();
  const { gpt, knowledge, skills, expiresAt } = preview;
  return (
    <Stack gap="4">
      <HStack gap="3">
        <CustomGptIcon customGpt={gpt} size="md" />
        <Text fontWeight="semibold" fontSize="lg">
          {gpt.name || t("custom_gpt_default_name")}
        </Text>
      </HStack>
      <Text fontSize="sm" color="fg.muted" lineClamp={4} whiteSpace="pre-wrap">
        {gpt.systemPrompt}
      </Text>
      <PreviewSettings gpt={gpt} />
      {skills.length > 0 && <PreviewSkills skills={skills} />}
      {knowledge && knowledge.collectionNames.length > 0 && (
        <Text fontSize="sm" color="fg.muted">
          {t("custom_gpt_import_knowledge_hint", {
            names: knowledge.collectionNames.join(", "),
          })}
        </Text>
      )}
      <Text fontSize="xs" color="fg.muted">
        {t("share_chat_link_expires", {
          date: new Date(expiresAt).toLocaleString(),
        })}
      </Text>
    </Stack>
  );
}

interface CustomGptSharePreviewProps {
  preview: RedeemedCustomGpt;
  onAdd: () => void;
  onClose: () => void;
}

/** Shows a shared GPT before it is added to the user's GPTs. */
export function CustomGptSharePreview({
  preview,
  onAdd,
  onClose,
}: CustomGptSharePreviewProps) {
  const { t } = useTranslation();
  return (
    <Dialog.Root
      open
      onOpenChange={(event) => {
        if (!event.open) onClose();
      }}
      size="md"
    >
      <Dialog.Backdrop />
      <Dialog.Positioner>
        <Dialog.Content data-testid="CustomGptSharePreview">
          <Dialog.Header>
            <Dialog.Title>{t("custom_gpt_share_preview_title")}</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>
            <PreviewBody preview={preview} />
          </Dialog.Body>
          <Dialog.Footer>
            <Button variant="outline" onClick={onClose}>
              {t("custom_gpt_share_preview_cancel")}
            </Button>
            <Button
              colorPalette="blue"
              onClick={onAdd}
              data-testid="CustomGptSharePreviewAddBtn"
            >
              {t("custom_gpt_share_preview_add")}
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Positioner>
    </Dialog.Root>
  );
}
