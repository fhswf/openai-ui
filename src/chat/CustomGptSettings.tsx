import React, { useRef } from "react";
import { Button, Heading, HStack, Stack, Text } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { MdAdd } from "react-icons/md";
import { LuUpload } from "react-icons/lu";
import { v7 as uuidv7 } from "uuid";
import { toaster } from "../components/ui/toaster";
import {
  CustomGptImportError,
  parseCustomGptImport,
} from "./utils/customGptTransfer";
import { useCustomGpts } from "./hooks";
import { CustomGptCard } from "./CustomGptCard";
import { showCustomGptImportedToasts } from "./customGptImportToasts";

export function CustomGptSettings() {
  const { t } = useTranslation();
  const {
    customGpts,
    updateCustomGpt,
    addCustomGpt,
    removeCustomGpt,
    importCustomGpt,
    duplicateCustomGpt,
    moveCustomGpt,
    defaultCustomGptId,
    setDefaultCustomGpt,
  } = useCustomGpts();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImportFile = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    // Allow choosing the same file again.
    event.target.value = "";
    if (!file) return;
    try {
      const imported = parseCustomGptImport(await file.text(), uuidv7());
      importCustomGpt(imported.gpt);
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

  return (
    <Stack gap="3" paddingBlockStart="2em" data-tour="custom-gpt-settings">
      <Heading size="md">{t("custom_gpts")}</Heading>
      <Text>{t("custom_gpts_help")}</Text>

      {customGpts.map((customGpt, index) => (
        <CustomGptCard
          key={customGpt.id}
          customGpt={customGpt}
          updateCustomGpt={updateCustomGpt}
          removeCustomGpt={removeCustomGpt}
          duplicateCustomGpt={duplicateCustomGpt}
          moveCustomGpt={moveCustomGpt}
          isFirst={index === 0}
          isLast={index === customGpts.length - 1}
          isDefault={customGpt.id === defaultCustomGptId}
          setDefaultCustomGpt={setDefaultCustomGpt}
        />
      ))}

      <HStack gap="2" flexWrap="wrap" data-tour="custom-gpt-add">
        <Button variant="outline" onClick={addCustomGpt}>
          <MdAdd /> {t("custom_gpt_add")}
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            fileInputRef.current?.click();
          }}
          data-testid="CustomGptImportBtn"
        >
          <LuUpload /> {t("custom_gpt_import")}
        </Button>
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
      </HStack>
    </Stack>
  );
}
