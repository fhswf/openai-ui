import React from "react";
import {
  Button,
  Field,
  FileUpload,
  FileUploadFileAcceptDetails,
  Stack,
} from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { HiUpload } from "react-icons/hi";
import { toaster } from "../../../components/ui/toaster";
import { useGlobal } from "../../context";
import { initState } from "../../context/initState";
import { GlobalState } from "../../context/types";
import { exportSettings, importSettings } from "../../utils/settings";

export function BackupSection() {
  const { t } = useTranslation();
  const { setState, setIs } = useGlobal();

  const handleImport = (details: FileUploadFileAcceptDetails) => {
    const file = details.files[0];
    if (!file) return;
    importSettings(file)
      .then((settings: GlobalState) => {
        setIs({ config: false });
        setState({ ...initState, ...settings });
        toaster.create({
          title: t("import_settings_success"),
          description: t("import_settings_success_desc"),
          duration: 5000,
          type: "success",
        });
      })
      .catch((error) => {
        console.error("Error importing settings:", error);
        toaster.create({
          title: t("import_settings_error"),
          description: error.message || t("import_settings_error_desc"),
          duration: 5000,
          type: "error",
        });
      });
  };

  return (
    <Stack gap="6">
      <Stack direction={{ base: "column", md: "row" }} gap="6">
        <Field.Root>
          <Field.Label>{t("export_settings")}</Field.Label>
          <Button variant="outline" colorPalette="blue" onClick={exportSettings}>
            {t("export")}
          </Button>
          <Field.HelperText>{t("export_settings_help")}</Field.HelperText>
        </Field.Root>

        <Field.Root>
          <Field.Label>{t("import_settings")}</Field.Label>
          <FileUpload.Root
            accept={["application/json"]}
            onFileAccept={handleImport}
          >
            <FileUpload.HiddenInput />
            <FileUpload.Trigger asChild>
              <Button variant="outline" size="sm">
                <HiUpload /> {t("import")}
              </Button>
            </FileUpload.Trigger>
          </FileUpload.Root>
          <Field.HelperText>{t("import_settings_help")}</Field.HelperText>
        </Field.Root>
      </Stack>

      <Button
        alignSelf="flex-start"
        variant="outline"
        colorPalette="red"
        onClick={() => setState(initState)}
        data-testid="SettingsRefreshBtn"
      >
        {t("Reset")}
      </Button>
    </Stack>
  );
}
