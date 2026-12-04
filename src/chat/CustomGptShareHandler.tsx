import React, { useEffect, useState } from "react";
import { Button, Dialog, HStack, Stack, Text } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { v7 as uuidv7 } from "uuid";
import { toaster } from "../components/ui/toaster";
import { useCustomGpts } from "./hooks/useCustomGpts";
import { CustomGptIcon } from "./CustomGptIcon";
import { CustomGptImportError } from "./utils/customGptTransfer";
import {
  CustomGptShareError,
  consumeCustomGptShareParams,
  redeemCustomGptShareLink,
  restorePendingCustomGptShare,
  type RedeemedCustomGpt,
} from "./service/customGptShare";

function shareErrorText(error: unknown): string {
  if (error instanceof CustomGptShareError) {
    return `custom_gpt_share_preview_error_${error.code}`;
  }
  if (error instanceof CustomGptImportError) {
    return `custom_gpt_import_error_${error.code}`;
  }
  return "unknown_error";
}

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

/**
 * Opens GPT share links: loads and decrypts the GPT, shows a preview and adds
 * it to the user's GPTs only after confirmation.
 */
export function CustomGptShareHandler() {
  const { t } = useTranslation();
  const { importCustomGpt } = useCustomGpts();
  const [preview, setPreview] = useState<RedeemedCustomGpt | null>(null);

  useEffect(() => {
    restorePendingCustomGptShare();
    const params = consumeCustomGptShareParams();
    if (!params) return;
    redeemCustomGptShareLink(params.token, params.key, uuidv7())
      .then(setPreview)
      .catch((error: unknown) => {
        console.error("Could not open the shared GPT:", error);
        toaster.create({
          title: t("custom_gpt_share_preview_error"),
          description: t(shareErrorText(error)),
          type: "error",
          duration: 8000,
        });
      });
  }, [t]);

  if (!preview) return null;
  const { gpt, knowledge, expiresAt } = preview;
  const name = gpt.name || t("custom_gpt_default_name");
  const defaultValue = t("custom_gpt_share_preview_default");

  const addGpt = () => {
    importCustomGpt(gpt);
    toaster.create({
      title: t("custom_gpt_import_success", { name }),
      type: "success",
      duration: 4000,
    });
    if (knowledge && knowledge.collectionNames.length > 0) {
      toaster.create({
        title: t("custom_gpt_import_knowledge_hint_title"),
        description: t("custom_gpt_import_knowledge_hint", {
          names: knowledge.collectionNames.join(", "),
        }),
        type: "info",
        duration: 10000,
      });
    }
    setPreview(null);
  };

  return (
    <Dialog.Root
      open
      onOpenChange={(event) => {
        if (!event.open) setPreview(null);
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
            <Stack gap="4">
              <HStack gap="3">
                <CustomGptIcon customGpt={gpt} size="md" />
                <Text fontWeight="semibold" fontSize="lg">
                  {name}
                </Text>
              </HStack>
              <Text
                fontSize="sm"
                color="fg.muted"
                lineClamp={4}
                whiteSpace="pre-wrap"
              >
                {gpt.systemPrompt}
              </Text>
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
                <PreviewRow
                  label={t("custom_gpt_share_preview_tools")}
                  value={
                    gpt.tools === undefined
                      ? defaultValue
                      : gpt.tools.join(", ") ||
                        t("custom_gpt_share_preview_no_tools")
                  }
                />
              </Stack>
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
          </Dialog.Body>
          <Dialog.Footer>
            <Button
              variant="outline"
              onClick={() => {
                setPreview(null);
              }}
            >
              {t("custom_gpt_share_preview_cancel")}
            </Button>
            <Button
              colorPalette="blue"
              onClick={addGpt}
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
