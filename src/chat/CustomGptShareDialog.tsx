import React, { useState } from "react";
import {
  Button,
  Dialog,
  Field,
  HStack,
  IconButton,
  Input,
  NativeSelect,
  Stack,
  Text,
} from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { LuLink, LuX } from "react-icons/lu";
import { toaster } from "../components/ui/toaster";
import type { CustomGpt } from "./context/types";
import type { CustomGptExport } from "./utils/customGptTransfer";
import {
  CUSTOM_GPT_SHARE_EXPIRY_DAYS,
  CustomGptShareError,
  createCustomGptShareLink,
  revokeCustomGptShareLink,
  type CustomGptShareExpiryDays,
  type CustomGptShareLink,
} from "./service/customGptShare";

interface CustomGptShareDialogProps {
  customGpt: CustomGpt;
  /** Builds the export at the moment the link is created. */
  getExportData: () => CustomGptExport;
}

function showError(title: string, description?: string) {
  toaster.create({ title, description, type: "error", duration: 6000 });
}

function showSuccess(title: string) {
  toaster.create({ title, type: "success", duration: 4000 });
}

/** Creates, copies and revokes the share link; errors are shown as toasts. */
function useCustomGptShareLink(getExportData: () => CustomGptExport) {
  const { t } = useTranslation();
  const [link, setLink] = useState<CustomGptShareLink | null>(null);
  const [busy, setBusy] = useState(false);

  const createLink = async (expiresInDays: CustomGptShareExpiryDays) => {
    setBusy(true);
    try {
      setLink(await createCustomGptShareLink(getExportData(), expiresInDays));
    } catch (error) {
      console.error("Could not create GPT share link: %o", error);
      const unavailable =
        error instanceof CustomGptShareError && error.code === "unavailable";
      showError(
        t(
          unavailable
            ? "custom_gpt_share_link_unavailable"
            : "custom_gpt_share_link_failed",
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      showSuccess(t("share_chat_link_copied"));
    } catch (error) {
      console.error("Could not copy GPT share link: %o", error);
      showError(t("custom_gpt_share_link_copy_failed"));
    }
  };

  const revokeLink = async (token: string) => {
    setBusy(true);
    try {
      await revokeCustomGptShareLink(token);
      setLink(null);
      showSuccess(t("share_chat_link_revoked"));
    } catch (error) {
      console.error("Could not revoke GPT share link: %o", error);
      showError(t("custom_gpt_share_link_revoke_failed"));
    } finally {
      setBusy(false);
    }
  };

  return { link, busy, createLink, copyLink, revokeLink };
}

interface ShareLinkFormProps {
  busy: boolean;
  onCreate: (expiresInDays: CustomGptShareExpiryDays) => void;
}

/** Choose the expiry and create the link. */
function ShareLinkForm({ busy, onCreate }: ShareLinkFormProps) {
  const { t } = useTranslation();
  const [expiresInDays, setExpiresInDays] =
    useState<CustomGptShareExpiryDays>(7);
  return (
    <Stack gap="3">
      <Field.Root>
        <Field.Label>{t("custom_gpt_share_link_expiry")}</Field.Label>
        <NativeSelect.Root>
          <NativeSelect.Field
            value={String(expiresInDays)}
            onChange={(event) => {
              const days = CUSTOM_GPT_SHARE_EXPIRY_DAYS.find(
                (option) => option === Number(event.target.value),
              );
              if (days) setExpiresInDays(days);
            }}
            data-testid="CustomGptShareLinkExpiry"
          >
            {CUSTOM_GPT_SHARE_EXPIRY_DAYS.map((days) => (
              <option key={days} value={days}>
                {t(`custom_gpt_share_link_expiry_${days}`)}
              </option>
            ))}
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
      </Field.Root>
      <Button
        alignSelf="flex-start"
        colorPalette="blue"
        loading={busy}
        onClick={() => {
          onCreate(expiresInDays);
        }}
        data-testid="CustomGptCreateShareLinkBtn"
      >
        {t("custom_gpt_share_link_create")}
      </Button>
    </Stack>
  );
}

interface ShareLinkResultProps {
  link: CustomGptShareLink;
  busy: boolean;
  onCopy: () => void;
  onRevoke: () => void;
}

/** The created link with copy and revoke. */
function ShareLinkResult({
  link,
  busy,
  onCopy,
  onRevoke,
}: ShareLinkResultProps) {
  const { t } = useTranslation();
  return (
    <Stack gap="2">
      <Input
        value={link.url}
        readOnly
        aria-label={t("share_chat_link_label")}
        data-testid="CustomGptShareLinkUrl"
      />
      <Text fontSize="sm" color="fg.muted">
        {t("share_chat_link_expires", {
          date: new Date(link.expiresAt).toLocaleString(),
        })}
      </Text>
      <HStack flexWrap="wrap">
        <Button variant="outline" onClick={onCopy}>
          {t("share_chat_copy_link")}
        </Button>
        <Button
          colorPalette="red"
          variant="outline"
          loading={busy}
          onClick={onRevoke}
        >
          {t("share_chat_revoke_link")}
        </Button>
      </HStack>
    </Stack>
  );
}

/** Dialog to share one GPT via an encrypted link with a chosen expiry. */
export function CustomGptShareDialog({
  customGpt,
  getExportData,
}: CustomGptShareDialogProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { link, busy, createLink, copyLink, revokeLink } =
    useCustomGptShareLink(getExportData);
  const name = customGpt.name || t("custom_gpt_default_name");

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(event) => {
        setOpen(event.open);
      }}
      size="md"
    >
      <Dialog.Trigger asChild>
        <Button variant="outline" data-testid="CustomGptShareLinkBtn">
          <LuLink /> {t("custom_gpt_share_link")}
        </Button>
      </Dialog.Trigger>
      <Dialog.Backdrop />
      <Dialog.Positioner>
        <Dialog.Content data-testid="CustomGptShareDialog">
          <Dialog.CloseTrigger asChild>
            <IconButton aria-label={t("close")} variant="ghost">
              <LuX />
            </IconButton>
          </Dialog.CloseTrigger>
          <Dialog.Header>
            <Dialog.Title>
              {t("custom_gpt_share_link_title", { name })}
            </Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>
            <Stack gap="4">
              <Text fontSize="sm" color="fg.muted">
                {t("custom_gpt_share_link_help")}
              </Text>
              {link ? (
                <ShareLinkResult
                  link={link}
                  busy={busy}
                  onCopy={() => {
                    void copyLink(link.url);
                  }}
                  onRevoke={() => {
                    void revokeLink(link.token);
                  }}
                />
              ) : (
                <ShareLinkForm
                  busy={busy}
                  onCreate={(days) => {
                    void createLink(days);
                  }}
                />
              )}
            </Stack>
          </Dialog.Body>
        </Dialog.Content>
      </Dialog.Positioner>
    </Dialog.Root>
  );
}
