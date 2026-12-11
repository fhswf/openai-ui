import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Dialog,
  Flex,
  HStack,
  IconButton,
  Portal,
  Stack,
  StackSeparator,
  Text,
} from "@chakra-ui/react";
import {
  LuDownload,
  LuEye,
  LuFileText,
  LuImage,
  LuPaperclip,
  LuTrash2,
} from "react-icons/lu";
import { useTranslation } from "react-i18next";
import { toaster } from "../components/ui/toaster";
import { useGlobal } from "./context";
import {
  canDeleteVaultAttachment,
  deleteOpfsFile,
  deleteVaultAttachment,
  getAttachmentStorageId,
  getInputFileMimeType,
  getOpfsFile,
} from "./utils/attachments";
import { getChatAttachmentReferences } from "./utils/chatAttachments";
import { useSettingsNavigation } from "./settings/SettingsNavigationContext";

function formatSize(size?: number): string {
  if (size == null) return "";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

/** "bericht.final.pdf" -> "PDF"; ohne Endung leer. */
function fileExtension(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot > 0 ? filename.slice(dot + 1).toUpperCase() : "";
}

export function ChatAttachmentManager() {
  const { chat, currentChat, options, setState } = useGlobal();
  const { t } = useTranslation();
  const mobile = useSettingsNavigation().layout === "mobile";
  const selectedChat = chat?.[currentChat];
  const chatId = selectedChat ? String(selectedChat.id) : "";
  const references = useMemo(
    () => getChatAttachmentReferences(selectedChat),
    [selectedChat]
  );
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [preview, setPreview] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewText, setPreviewText] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    if (!preview) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(preview);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [preview]);

  const getFile = async (reference: (typeof references)[number]) => {
    const attachmentId = await getAttachmentStorageId(
      reference.attachmentId,
      reference.opfsName
    );
    const file = await getOpfsFile(reference.opfsName, chatId, attachmentId);
    return new File([file], reference.filename, {
      type: file.type || getInputFileMimeType(reference.filename),
      lastModified: file.lastModified,
    });
  };

  const view = async (reference: (typeof references)[number], key: string) => {
    setBusyKey(key);
    try {
      const file = await getFile(reference);
      setPreview(file);
      const type = file.type || getInputFileMimeType(reference.filename);
      if (
        type.startsWith("text/") ||
        ["application/json", "application/xml"].includes(type)
      ) {
        setPreviewText(await file.text());
      } else {
        setPreviewText(null);
      }
      setDialogOpen(true);
    } catch (error) {
      console.error("Could not open attachment:", error);
      toaster.create({
        title: t("attachment_unavailable"),
        description: error instanceof Error ? error.message : String(error),
        duration: 6000,
        type: "error",
      });
    } finally {
      setBusyKey(null);
    }
  };

  const download = async (
    reference: (typeof references)[number],
    key: string
  ) => {
    setBusyKey(key);
    try {
      const file = await getFile(reference);
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = reference.filename;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      console.error("Could not download attachment:", error);
      toaster.create({
        title: t("attachment_unavailable"),
        description: error instanceof Error ? error.message : String(error),
        duration: 6000,
        type: "error",
      });
    } finally {
      setBusyKey(null);
    }
  };

  const remove = async (
    reference: (typeof references)[number],
    key: string
  ) => {
    setBusyKey(key);
    try {
      const attachmentId = await getAttachmentStorageId(
        reference.attachmentId,
        reference.opfsName
      );
      if (options.general.zkStorage && canDeleteVaultAttachment(chatId)) {
        await deleteVaultAttachment(chatId, attachmentId);
      }
      await deleteOpfsFile(reference.opfsName).catch(() => undefined);

      const matchesReference = (item: any, filename: string) => {
        if (reference.attachmentId && item.attachmentId) {
          return item.attachmentId === reference.attachmentId;
        }
        return filename === reference.opfsName;
      };
      const nextChat = [...chat];
      const current = { ...nextChat[currentChat] };
      current.messages = current.messages.map((message) => {
        const updated: any = { ...message };
        if (Array.isArray(message.content)) {
          updated.content = message.content.filter((item: any) => {
            if (item.type === "input_image" && item.image_url?.startsWith("opfs://")) {
              const opfsName = item.image_url.slice("opfs://".length);
              return !matchesReference(item, opfsName);
            }
            if (item.type === "input_file") {
              return !matchesReference(item, item.opfsName || item.filename);
            }
            return true;
          });
        }
        if (message.images && typeof message.images === "object") {
          updated.images = Object.fromEntries(
            Object.entries(message.images).filter(([key, image]: [string, any]) => {
              const filename = image?.url?.startsWith("opfs://")
                ? image.url.slice("opfs://".length)
                : image?.name;
              if (reference.attachmentId && (image?.id || image?.file_id)) {
                return (image.id || image.file_id) !== reference.attachmentId;
              }
              return filename !== reference.opfsName && key !== reference.opfsName;
            })
          );
        }
        return updated;
      });
      nextChat[currentChat] = current;
      setState({ chat: nextChat });
    } catch (error) {
      console.error("Could not delete attachment:", error);
      toaster.create({
        title: t("error_occurred"),
        description: error instanceof Error ? error.message : String(error),
        duration: 6000,
        type: "error",
      });
    } finally {
      setBusyKey(null);
    }
  };

  if (references.length === 0) {
    return (
      <Flex
        direction="column"
        align="center"
        gap="2"
        py="10"
        px="4"
        textAlign="center"
        color="fg.muted"
        borderWidth={mobile ? 0 : "1px"}
        borderStyle="dashed"
        borderRadius="xl"
        bg={mobile ? "bg.panel" : undefined}
      >
        <LuPaperclip aria-hidden size="24" />
        <Text>{t("settings_attachments_empty")}</Text>
      </Flex>
    );
  }

  const previewType = preview?.type || getInputFileMimeType(preview?.name || "");
  const canDelete = !options.general.zkStorage || canDeleteVaultAttachment(chatId);

  return (
    <>
      <Stack
        gap="0"
        separator={<StackSeparator borderColor="border.muted" />}
        borderRadius="xl"
        overflow="hidden"
        {...(mobile ? { bg: "bg.panel" } : { borderWidth: "1px" })}
      >
        {references.map((reference, index) => {
          const key = `${reference.attachmentId ?? reference.opfsName}-${index}`;
          const mimeType = getInputFileMimeType(reference.filename);
          const isImage = mimeType.startsWith("image/");
          const FileIcon = isImage ? LuImage : LuFileText;
          const meta = [
            isImage ? t("settings_attachment_image") : fileExtension(reference.filename),
            formatSize(reference.size),
          ]
            .filter(Boolean)
            .join(" · ");
          const busy = busyKey !== null;

          return (
            <HStack key={key} gap="3" minH="60px" px="4" py="2">
              <Box color="fg.muted" flexShrink={0}>
                <FileIcon aria-hidden size="18" />
              </Box>
              <Box flex="1" minW="0">
                <Text fontWeight="medium" truncate title={reference.filename}>
                  {reference.filename}
                </Text>
                {meta && (
                  <Text fontSize="xs" color="fg.muted">
                    {meta}
                  </Text>
                )}
              </Box>
              {mobile ? (
                // Mobil: Icon-Buttons, damit drei Aktionen in eine Zeile passen.
                <HStack gap="0">
                  <IconButton
                    aria-label={t("view_attachment")}
                    variant="ghost"
                    loading={busyKey === `view-${key}`}
                    disabled={busy}
                    onClick={() => void view(reference, `view-${key}`)}
                  >
                    <LuEye />
                  </IconButton>
                  <IconButton
                    aria-label={t("download_attachment")}
                    variant="ghost"
                    loading={busyKey === `download-${key}`}
                    disabled={busy}
                    onClick={() => void download(reference, `download-${key}`)}
                  >
                    <LuDownload />
                  </IconButton>
                  {canDelete && (
                    <IconButton
                      aria-label={t("delete_attachment")}
                      variant="ghost"
                      color="fg.error"
                      loading={busyKey === `delete-${key}`}
                      disabled={busy}
                      onClick={() => void remove(reference, `delete-${key}`)}
                    >
                      <LuTrash2 />
                    </IconButton>
                  )}
                </HStack>
              ) : (
                <HStack gap="1">
                  <Button
                    variant="ghost"
                    size="sm"
                    loading={busyKey === `view-${key}`}
                    disabled={busy}
                    onClick={() => void view(reference, `view-${key}`)}
                  >
                    {t("settings_attachment_view")}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    loading={busyKey === `download-${key}`}
                    disabled={busy}
                    onClick={() => void download(reference, `download-${key}`)}
                  >
                    {t("settings_attachment_download")}
                  </Button>
                  {canDelete && (
                    <Button
                      variant="ghost"
                      size="sm"
                      color="fg.error"
                      loading={busyKey === `delete-${key}`}
                      disabled={busy}
                      onClick={() => void remove(reference, `delete-${key}`)}
                    >
                      {t("settings_attachment_delete")}
                    </Button>
                  )}
                </HStack>
              )}
            </HStack>
          );
        })}
      </Stack>
      <Text fontSize="sm" color="fg.muted" mt="2" mx={mobile ? "1" : "0"}>
        {t("chat_attachments_help")}
      </Text>

      <Dialog.Root
        open={dialogOpen}
        onOpenChange={(event) => {
          setDialogOpen(event.open);
          if (!event.open) {
            setPreview(null);
            setPreviewText(null);
          }
        }}
        size="xl"
      >
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content maxH="90vh">
              <Dialog.Header>
                <Dialog.Title>{preview?.name}</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body overflow="auto">
                {previewUrl && previewType.startsWith("image/") ? (
                  <img
                    src={previewUrl}
                    alt={preview?.name}
                    style={{ maxWidth: "100%", maxHeight: "70vh" }}
                  />
                ) : previewUrl && previewType === "application/pdf" ? (
                  <iframe
                    src={previewUrl}
                    title={preview?.name}
                    style={{ width: "100%", height: "70vh", border: 0 }}
                  />
                ) : previewText != null ? (
                  <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                    {previewText}
                  </pre>
                ) : (
                  <Text>{t("attachment_no_preview")}</Text>
                )}
              </Dialog.Body>
              <Dialog.Footer>
                <Button
                  variant="outline"
                  onClick={() => {
                    setDialogOpen(false);
                    setPreview(null);
                    setPreviewText(null);
                  }}
                >
                  {t("close")}
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </>
  );
}
