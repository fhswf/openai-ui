import React, { useRef } from "react";
import {
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  IconButton,
  Text,
} from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import {
  LuArrowDown,
  LuArrowUp,
  LuChevronRight,
  LuCopy,
  LuDownload,
  LuEllipsisVertical,
  LuLink,
  LuPlus,
  LuStar,
  LuTrash2,
  LuUpload,
} from "react-icons/lu";
import { v7 as uuidv7 } from "uuid";
import {
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuSeparator,
  MenuTrigger,
} from "../../../components/ui/menu";
import { toaster } from "../../../components/ui/toaster";
import type { CustomGpt } from "../../context/types";
import { CustomGptIcon } from "../../CustomGptIcon";
import { showCustomGptImportedToasts } from "../../customGptImportToasts";
import { CustomGptShareDialog } from "../../CustomGptShareDialog";
import { useCustomGpts } from "../../hooks";
import {
  CustomGptImportError,
  parseCustomGptImport,
} from "../../utils/customGptTransfer";
import { useSettingsNavigation } from "../SettingsNavigationContext";
import { SettingsActionRow, SettingsGroup } from "../SettingsRows";
import { describeCustomGpt } from "./describeCustomGpt";
import { useGptActions, type GptActions } from "./useGptActions";

/** Datei-Import eines GPTs: versteckter Datei-Dialog plus Fehlermeldungen. */
function useGptImport() {
  const { t } = useTranslation();
  const { importCustomGpt } = useCustomGpts();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImportFile = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    // Dieselbe Datei soll sich erneut auswählen lassen.
    event.target.value = "";
    if (!file) return;
    try {
      const imported = parseCustomGptImport(await file.text(), uuidv7());
      importCustomGpt(imported);
      showCustomGptImportedToasts(t, imported);
    } catch (error) {
      console.error("Could not import custom GPT: %o", error);
      const code =
        error instanceof CustomGptImportError ? error.code : "invalid_json";
      toaster.create({
        title: t("custom_gpt_import_failed"),
        description: t(`custom_gpt_import_error_${code}`),
        type: "error",
        duration: 6000,
      });
    }
  };

  return {
    openFilePicker: () => fileInputRef.current?.click(),
    fileInput: (
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(event) => {
          void handleImportFile(event);
        }}
        data-testid="CustomGptImportInput"
      />
    ),
  };
}

/** Alle eigenen GPTs als Liste, darunter Hinzufügen und Importieren. */
export function GptList() {
  const { t } = useTranslation();
  const { push, layout } = useSettingsNavigation();
  const { customGpts, addCustomGpt } = useCustomGpts();
  const { openFilePicker, fileInput } = useGptImport();
  const addAndOpen = () => {
    push({ kind: "gpt", gptId: addCustomGpt() });
  };

  if (layout === "mobile") {
    return (
      <Box data-tour="custom-gpt-settings">
        {customGpts.length > 0 && (
          <SettingsGroup>
            {customGpts.map((customGpt, index) => (
              <MobileGptRow
                key={customGpt.id}
                customGpt={customGpt}
                tourTarget={index === 0}
              />
            ))}
          </SettingsGroup>
        )}
        <Box data-tour="custom-gpt-add">
          <SettingsGroup
            footer={
              customGpts.length > 0 ? t("settings_gpt_mobile_hint") : undefined
            }
          >
            <SettingsActionRow onClick={addAndOpen} data-testid="CustomGptAddBtn">
              {t("settings_gpt_new")}
            </SettingsActionRow>
            <SettingsActionRow
              onClick={openFilePicker}
              data-testid="CustomGptImportBtn"
            >
              {t("settings_gpt_import_file")}
            </SettingsActionRow>
          </SettingsGroup>
        </Box>
        {fileInput}
      </Box>
    );
  }

  return (
    <Box data-tour="custom-gpt-settings">
      {customGpts.length === 0 ? (
        <Box
          borderWidth="1px"
          borderStyle="dashed"
          borderRadius="lg"
          px="4"
          py="8"
          mb="4"
          textAlign="center"
          color="fg.muted"
          fontSize="sm"
        >
          {t("settings_gpt_empty")}
        </Box>
      ) : (
        <SettingsGroup variant="card">
          {customGpts.map((customGpt, index) => (
            <GptRow
              key={customGpt.id}
              customGpt={customGpt}
              // Nur die erste Zeile ist Tour-Ziel, damit die Tour genau ein Element findet.
              tourTarget={index === 0}
            />
          ))}
        </SettingsGroup>
      )}

      <HStack gap="2" wrap="wrap" data-tour="custom-gpt-add">
        <Button
          size="sm"
          variant="outline"
          onClick={addAndOpen}
          data-testid="CustomGptAddBtn"
        >
          <LuPlus aria-hidden /> {t("custom_gpt_add")}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={openFilePicker}
          data-testid="CustomGptImportBtn"
        >
          <LuUpload aria-hidden /> {t("custom_gpt_import")}
        </Button>
        {fileInput}
      </HStack>
    </Box>
  );
}

/**
 * Gefüllter Stern für Favoriten.
 * Hell bewusst nicht yellow.fg: Das ist die dunkle Textfarbe für Gelb auf Weiß und
 * lässt den Stern fast braun wirken. Dunkel passt yellow.fg (ein helles Gelb).
 */
function FavoriteStar() {
  const { t } = useTranslation();
  return (
    <Box color={{ _light: "yellow.500", _dark: "yellow.fg" }} flexShrink={0}>
      <LuStar
        fill="currentColor"
        role="img"
        aria-label={t("custom_gpt_favorite")}
      />
    </Box>
  );
}

/** Meta-Zeile wie „Modell: gpt-5 · 2 Dokumentsammlungen“. */
function useGptMeta(customGpt: CustomGpt) {
  const { t } = useTranslation();
  return describeCustomGpt(customGpt)
    .map((part) => t(part.key, part.values))
    .join(" · ");
}

/** Mobil: ganze Zeile antippen öffnet das GPT; Aktionen stehen auf dessen Seite. */
function MobileGptRow({
  customGpt,
  tourTarget,
}: {
  customGpt: CustomGpt;
  tourTarget: boolean;
}) {
  const { t } = useTranslation();
  const { push } = useSettingsNavigation();
  const meta = useGptMeta(customGpt);

  return (
    <Button
      variant="ghost"
      w="full"
      h="auto"
      minH="60px"
      px="3.5"
      py="2"
      gap="3"
      borderRadius="0"
      justifyContent="flex-start"
      fontWeight="normal"
      textAlign="start"
      onClick={() => {
        push({ kind: "gpt", gptId: customGpt.id });
      }}
      data-testid="CustomGptRow"
      data-tour={tourTarget ? "custom-gpt-card-actions" : undefined}
    >
      <CustomGptIcon customGpt={customGpt} size="md" />
      <Box flex="1" minW="0">
        <HStack gap="1.5" minW="0">
          <Text fontSize="md" truncate>
            {customGpt.name || t("custom_gpt_default_name")}
          </Text>
          {customGpt.favorite && <FavoriteStar />}
        </HStack>
        <Text fontSize="sm" color="fg.muted" truncate>
          {meta}
        </Text>
      </Box>
      <Box color="fg.subtle" flexShrink={0}>
        <LuChevronRight aria-hidden />
      </Box>
    </Button>
  );
}

function GptRow({
  customGpt,
  tourTarget,
}: {
  customGpt: CustomGpt;
  tourTarget: boolean;
}) {
  const { t } = useTranslation();
  const { push } = useSettingsNavigation();
  const actions = useGptActions(customGpt);
  const meta = useGptMeta(customGpt);

  return (
    <Flex align="center" gap="3" px="4" py="3" data-testid="CustomGptRow">
      <CustomGptIcon customGpt={customGpt} size="lg" />
      <Box flex="1" minW="0">
        <HStack gap="1.5" minW="0">
          <Text fontSize="sm" fontWeight="semibold" truncate>
            {actions.name}
          </Text>
          {customGpt.favorite && <FavoriteStar />}
          {actions.isDefault && (
            <Badge size="sm" colorPalette="blue" flexShrink={0}>
              {t("custom_gpt_default_share")}
            </Badge>
          )}
        </HStack>
        <Text fontSize="sm" color="fg.muted" truncate>
          {meta}
        </Text>
      </Box>
      <HStack
        gap="1"
        flexShrink={0}
        data-tour={tourTarget ? "custom-gpt-card-actions" : undefined}
      >
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            push({ kind: "gpt", gptId: customGpt.id });
          }}
          data-testid="CustomGptEditBtn"
        >
          {t("settings_gpt_edit")}
        </Button>
        <GptMenu actions={actions} />
      </HStack>
      <CustomGptShareDialog
        customGpt={customGpt}
        getExportData={actions.getExportData}
        exportGpt={actions.exportGpt}
        open={actions.shareOpen}
        onOpenChange={actions.setShareOpen}
      />
    </Flex>
  );
}

/** ⋯-Menü einer Zeile: Teilen, Exportieren, Duplizieren, Verschieben, Löschen. */
function GptMenu({ actions }: { actions: GptActions }) {
  const { t } = useTranslation();

  return (
    // "fixed": Die mobile Karte schneidet mit overflow="hidden" sonst das Menü ab.
    // Ohne Portal, weil der Einstellungsdialog den Fokus in sich festhält.
    <MenuRoot positioning={{ placement: "bottom-end", strategy: "fixed" }}>
      <MenuTrigger asChild>
        <IconButton
          size="sm"
          variant="ghost"
          aria-label={t("settings_gpt_more")}
          data-testid="CustomGptMenuBtn"
        >
          <LuEllipsisVertical />
        </IconButton>
      </MenuTrigger>
      <MenuContent portalled={false} minW="12rem">
        <GptMenuItems actions={actions} />
        <MenuSeparator />
        <MenuItem
          value="delete"
          color="fg.error"
          _hover={{ bg: "bg.error", color: "fg.error" }}
          onClick={() => actions.remove()}
          data-testid="CustomGptDeleteBtn"
        >
          <LuTrash2 aria-hidden /> {t("settings_gpt_delete")}
        </MenuItem>
      </MenuContent>
    </MenuRoot>
  );
}

/** Die gewöhnlichen Menüeinträge; „Löschen“ steht abgesetzt darunter. */
function GptMenuItems({ actions }: { actions: GptActions }) {
  const { t } = useTranslation();

  return (
    <>
    <MenuItem
      value="share"
      onClick={() => {
        actions.setShareOpen(true);
      }}
      data-testid="CustomGptShareLinkBtn"
    >
      <LuLink aria-hidden /> {t("custom_gpt_share_link")}
    </MenuItem>
    <MenuItem
      value="export"
      onClick={actions.exportGpt}
      data-testid="CustomGptExportBtn"
    >
      <LuDownload aria-hidden /> {t("custom_gpt_export")}
    </MenuItem>
    <MenuItem
      value="duplicate"
      onClick={actions.duplicate}
      data-testid="CustomGptDuplicateBtn"
    >
      <LuCopy aria-hidden /> {t("custom_gpt_duplicate")}
    </MenuItem>
    <MenuItem
      value="up"
      disabled={actions.isFirst}
      onClick={actions.moveUp}
      data-testid="CustomGptMoveUpBtn"
    >
      <LuArrowUp aria-hidden /> {t("custom_gpt_move_up")}
    </MenuItem>
    <MenuItem
      value="down"
      disabled={actions.isLast}
      onClick={actions.moveDown}
      data-testid="CustomGptMoveDownBtn"
    >
      <LuArrowDown aria-hidden /> {t("custom_gpt_move_down")}
    </MenuItem>
    </>
  );
}
