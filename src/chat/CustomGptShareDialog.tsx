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
import { LuX } from "react-icons/lu";
import { toaster } from "../components/ui/toaster";
import type { CustomGpt } from "./context/types";
import type { CustomGptExport } from "./utils/customGptTransfer";
import {
  CUSTOM_GPT_SHARE_EXPIRY_DAYS,
  CustomGptShareError,
  createCustomGptShareLink,
  fitsCustomGptShareLink,
  revokeCustomGptShareLink,
  type CustomGptShareExpiryDays,
  type CustomGptShareLink,
} from "./service/customGptShare";

interface CustomGptShareDialogProps {
  customGpt: CustomGpt;
  /** Builds the export at the moment the link is created. */
  getExportData: () => CustomGptExport;
  /** Downloads the GPT as a file, for GPTs that are too large for a link. */
  exportGpt: () => void;
  /** Opened from outside, e.g. from a menu or the editor header. */
  open: boolean;
  onOpenChange: React.Dispatch<boolean>;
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

/** The actions come straight from the hook, so their types stay in sync. */
type ShareLinkActions = ReturnType<typeof useCustomGptShareLink>;

type ShareLinkFormProps = Pick<ShareLinkActions, "busy" | "createLink">;

/** Choose the expiry and create the link. */
function ShareLinkForm({ busy, createLink }: ShareLinkFormProps) {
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
          void createLink(expiresInDays);
        }}
        data-testid="CustomGptCreateShareLinkBtn"
      >
        {t("custom_gpt_share_link_create")}
      </Button>
    </Stack>
  );
}

interface ShareLinkResultProps extends Pick<
  ShareLinkActions,
  "busy" | "copyLink" | "revokeLink"
> {
  link: CustomGptShareLink;
}

/** The created link with copy and revoke. */
function ShareLinkResult({
  link,
  busy,
  copyLink,
  revokeLink,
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
        <Button
          variant="outline"
          onClick={() => {
            void copyLink(link.url);
          }}
        >
          {t("share_chat_copy_link")}
        </Button>
        <Button
          colorPalette="red"
          variant="outline"
          loading={busy}
          onClick={() => {
            void revokeLink(link.token);
          }}
        >
          {t("share_chat_revoke_link")}
        </Button>
      </HStack>
    </Stack>
  );
}

/** Skills are sent along, which is easy to miss when the GPT uses all of them. */
function SharedSkillsNote({ exportData }: { exportData: CustomGptExport }) {
  const { t } = useTranslation();
  const skills = exportData.skills ?? [];
  if (skills.length === 0) return null;
  return (
    <Text fontSize="sm" data-testid="CustomGptSharedSkills">
      {t("custom_gpt_share_skills", {
        count: skills.length,
        names: skills.map((skill) => skill.name).join(", "),
      })}
    </Text>
  );
}

function TooLargeForLink({ exportGpt }: { exportGpt: () => void }) {
  const { t } = useTranslation();
  return (
    <Stack gap="3" data-testid="CustomGptShareTooLarge">
      <Text fontSize="sm" color="orange.fg">
        {t("custom_gpt_share_too_large")}
      </Text>
      <Button alignSelf="flex-start" colorPalette="blue" onClick={exportGpt}>
        {t("settings_gpt_export_file")}
      </Button>
    </Stack>
  );
}

interface ShareDialogBodyProps {
  exportData: CustomGptExport;
  exportGpt: () => void;
  shareLink: ShareLinkActions;
}

/** What is shared, and the form, the finished link or the file export. */
function ShareDialogBody({
  exportData,
  exportGpt,
  shareLink,
}: ShareDialogBodyProps) {
  const { t } = useTranslation();
  const { link, busy, createLink, copyLink, revokeLink } = shareLink;

  let content = <ShareLinkForm {...{ busy, createLink }} />;
  if (link) {
    content = <ShareLinkResult {...{ link, busy, copyLink, revokeLink }} />;
  } else if (!fitsCustomGptShareLink(exportData)) {
    content = <TooLargeForLink exportGpt={exportGpt} />;
  }

  return (
    <Stack gap="4">
      <Text fontSize="sm" color="fg.muted">
        {t("custom_gpt_share_link_help")}
      </Text>
      <SharedSkillsNote exportData={exportData} />
      {content}
    </Stack>
  );
}

/** Dialog to share one GPT via an encrypted link with a chosen expiry. */
export function CustomGptShareDialog({
  customGpt,
  getExportData,
  exportGpt,
  open,
  onOpenChange,
}: CustomGptShareDialogProps) {
  const { t } = useTranslation();
  // Kept here, so the link is still there when the dialog is opened again.
  const shareLink = useCustomGptShareLink(getExportData);
  const name = customGpt.name || t("custom_gpt_default_name");

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(event) => {
        onOpenChange(event.open);
      }}
      size="md"
    >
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
            {open && (
              <ShareDialogBody
                exportData={getExportData()}
                exportGpt={exportGpt}
                shareLink={shareLink}
              />
            )}
          </Dialog.Body>
        </Dialog.Content>
      </Dialog.Positioner>
    </Dialog.Root>
  );
}
