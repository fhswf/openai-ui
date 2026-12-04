import React from "react";
import { Button, Card, HStack, Stack, Text } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { MdDeleteOutline } from "react-icons/md";
import {
  LuArrowDown,
  LuArrowUp,
  LuCopy,
  LuDownload,
  LuShare2,
  LuStar,
} from "react-icons/lu";
import type { CustomGpt } from "./context/types";
import { useFileSearchRegistry } from "./hooks/useFileSearchRegistry";
import { listFileSearchStores } from "./utils/fileSearch";
import {
  customGptExportFileName,
  serializeCustomGpt,
} from "./utils/customGptTransfer";
import { downloadJsonFile } from "./utils/settings";
import { CustomGptIcon } from "./CustomGptIcon";
import { CustomGptShareDialog } from "./CustomGptShareDialog";
import { CustomGptAppearanceField } from "./CustomGptAppearanceField";
import {
  CustomGptModelField,
  CustomGptReasoningField,
} from "./CustomGptModelFields";
import { CustomGptToolsField } from "./CustomGptToolsField";
import { CustomGptKnowledgeField } from "./CustomGptKnowledgeField";
import {
  CustomGptBotStartsField,
  CustomGptNameField,
  CustomGptPromptField,
  CustomGptSharePurposeField,
  CustomGptShareTitleField,
} from "./CustomGptTextFields";
import type { CustomGptActions } from "./customGptEditorTypes";

export interface CustomGptCardProps extends Pick<
  CustomGptActions,
  | "updateCustomGpt"
  | "removeCustomGpt"
  | "duplicateCustomGpt"
  | "moveCustomGpt"
  | "setDefaultCustomGpt"
> {
  customGpt: CustomGpt;
  isFirst: boolean;
  isLast: boolean;
  isDefault: boolean;
}

/** Builds the export for the file download and the share link. */
function useCustomGptExport(customGpt: CustomGpt) {
  const { registry } = useFileSearchRegistry();

  const getExportData = () => {
    // Collections are exported by name only, as a hint for the recipient.
    const knownStores = listFileSearchStores(registry.tools);
    const collectionNames = (customGpt.knowledgeStoreIds ?? []).flatMap((id) =>
      knownStores.filter((store) => store.id === id).map((store) => store.name),
    );
    return serializeCustomGpt(customGpt, collectionNames, new Date());
  };

  const exportGpt = () => {
    downloadJsonFile(
      customGptExportFileName(customGpt.name),
      JSON.stringify(getExportData(), null, 2),
    );
  };

  return { getExportData, exportGpt };
}

/** Favorite, default and order: how the GPT appears in lists. */
function CustomGptListButtons({
  customGpt,
  updateCustomGpt,
  moveCustomGpt,
  setDefaultCustomGpt,
  isFirst,
  isLast,
  isDefault,
}: Omit<CustomGptCardProps, "removeCustomGpt" | "duplicateCustomGpt">) {
  const { t } = useTranslation();
  return (
    <HStack gap="2">
      <Button
        variant={customGpt.favorite ? "subtle" : "outline"}
        colorPalette={customGpt.favorite ? "yellow" : undefined}
        aria-pressed={customGpt.favorite ?? false}
        onClick={() => {
          updateCustomGpt(customGpt.id, {
            favorite: customGpt.favorite ? undefined : true,
          });
        }}
        data-testid="CustomGptFavoriteBtn"
      >
        <LuStar fill={customGpt.favorite ? "currentColor" : "none"} />{" "}
        {t("custom_gpt_favorite")}
      </Button>
      <Button
        variant={isDefault ? "subtle" : "outline"}
        colorPalette={isDefault ? "blue" : undefined}
        aria-pressed={isDefault}
        onClick={() => {
          setDefaultCustomGpt(isDefault ? undefined : customGpt.id);
        }}
        data-testid="CustomGptDefaultShareBtn"
      >
        <LuShare2 /> {t("custom_gpt_default_share")}
      </Button>
      <Button
        variant="outline"
        disabled={isFirst}
        onClick={() => {
          moveCustomGpt(customGpt.id, "up");
        }}
        data-testid="CustomGptMoveUpBtn"
      >
        <LuArrowUp /> {t("custom_gpt_move_up")}
      </Button>
      <Button
        variant="outline"
        disabled={isLast}
        onClick={() => {
          moveCustomGpt(customGpt.id, "down");
        }}
        data-testid="CustomGptMoveDownBtn"
      >
        <LuArrowDown /> {t("custom_gpt_move_down")}
      </Button>
    </HStack>
  );
}

/** Share, export, duplicate and delete. */
function CustomGptManageButtons({
  customGpt,
  duplicateCustomGpt,
  removeCustomGpt,
}: Pick<
  CustomGptCardProps,
  "customGpt" | "duplicateCustomGpt" | "removeCustomGpt"
>) {
  const { t } = useTranslation();
  const { getExportData, exportGpt } = useCustomGptExport(customGpt);
  return (
    <HStack gap="2" flexWrap="wrap">
      <CustomGptShareDialog
        customGpt={customGpt}
        getExportData={getExportData}
      />
      <Button
        variant="outline"
        onClick={exportGpt}
        data-testid="CustomGptExportBtn"
      >
        <LuDownload /> {t("custom_gpt_export")}
      </Button>
      <Button
        variant="outline"
        onClick={() => {
          duplicateCustomGpt(customGpt.id);
        }}
        data-testid="CustomGptDuplicateBtn"
      >
        <LuCopy /> {t("custom_gpt_duplicate")}
      </Button>
      <Button
        variant="outline"
        colorPalette="red"
        onClick={() => {
          removeCustomGpt(customGpt.id);
        }}
      >
        <MdDeleteOutline /> {t("custom_gpt_delete")}
      </Button>
    </HStack>
  );
}

export function CustomGptCard(props: CustomGptCardProps) {
  const { customGpt, updateCustomGpt, isFirst } = props;
  const { t } = useTranslation();
  const fieldProps = { customGpt, updateCustomGpt };
  return (
    <Card.Root variant="outline">
      <Card.Header paddingBlockEnd="0">
        <HStack gap="2" minW="0">
          <CustomGptIcon customGpt={customGpt} size="md" />
          <Text fontWeight="semibold" minW="0" truncate>
            {customGpt.name || t("custom_gpt_default_name")}
          </Text>
        </HStack>
      </Card.Header>
      <Card.Body>
        <Stack gap="4">
          <CustomGptNameField {...fieldProps} />
          <CustomGptAppearanceField {...fieldProps} />
          <CustomGptPromptField {...fieldProps} />
          <CustomGptModelField {...fieldProps} />
          <CustomGptReasoningField {...fieldProps} />
          <CustomGptToolsField {...fieldProps} />
          <CustomGptKnowledgeField {...fieldProps} />
          <CustomGptSharePurposeField {...fieldProps} />
          <CustomGptShareTitleField {...fieldProps} />
          <CustomGptBotStartsField {...fieldProps} />
          <HStack
            justify="space-between"
            gap="2"
            flexWrap="wrap"
            // Only the first card is a tour target, so the tour finds one element.
            data-tour={isFirst ? "custom-gpt-card-actions" : undefined}
          >
            <CustomGptListButtons {...props} />
            <CustomGptManageButtons {...props} />
          </HStack>
        </Stack>
      </Card.Body>
    </Card.Root>
  );
}
