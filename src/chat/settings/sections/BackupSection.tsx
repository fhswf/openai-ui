import React from "react";
import {
  Box,
  Button,
  FileUpload,
  FileUploadFileAcceptDetails,
  Flex,
  SimpleGrid,
  Text,
} from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { toaster } from "../../../components/ui/toaster";
import { useGlobal } from "../../context";
import { initState } from "../../context/initState";
import { GlobalState } from "../../context/types";
import { exportSettings, importSettings } from "../../utils/settings";
import { nonEmpty } from "../../utils/text";
import { useSettingsNavigation } from "../SettingsNavigationContext";
import { SettingsActionRow, SettingsGroup } from "../SettingsRows";

export function BackupSection() {
  const { t } = useTranslation();
  const { setState, setIs } = useGlobal();
  const { layout } = useSettingsNavigation();

  const handleImport = (details: FileUploadFileAcceptDetails) => {
    const file = details.files.at(0);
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
      .catch((error: unknown) => {
        console.error("Error importing settings:", error);
        const message =
          error instanceof Error ? nonEmpty(error.message) : undefined;
        toaster.create({
          title: t("import_settings_error"),
          description: message ?? t("import_settings_error_desc"),
          duration: 5000,
          type: "error",
        });
      });
  };

  const handleReset = () => {
    // Bisher wurde ohne Rückfrage alles gelöscht, auch alle Chats.
    if (!window.confirm(t("settings_reset_confirm"))) return;
    setState(initState);
  };

  // FileUpload öffnet beim Klick auf den Trigger den Dateidialog des Browsers.
  const importTrigger = (button: React.ReactElement) => (
    <FileUpload.Root
      accept={["application/json"]}
      onFileAccept={handleImport}
      w="auto"
    >
      <FileUpload.HiddenInput />
      <FileUpload.Trigger asChild>{button}</FileUpload.Trigger>
    </FileUpload.Root>
  );

  if (layout === "mobile") {
    return (
      <>
        <SettingsGroup footer={t("settings_backup_mobile_footer")}>
          <SettingsActionRow onClick={exportSettings}>
            {t("export_settings")}
          </SettingsActionRow>
          {importTrigger(
            <SettingsActionRow>{t("import_settings")}</SettingsActionRow>,
          )}
        </SettingsGroup>
        <SettingsGroup footer={t("settings_reset_desc")}>
          <SettingsActionRow
            tone="red"
            onClick={handleReset}
            data-testid="SettingsRefreshBtn"
          >
            {t("settings_reset_all")}
          </SettingsActionRow>
        </SettingsGroup>
      </>
    );
  }

  return (
    <>
      <SimpleGrid columns={2} gap="3">
        <BackupCard
          title={t("export")}
          description={t("settings_export_desc")}
          action={
            <Button variant="outline" size="sm" onClick={exportSettings}>
              {t("settings_export_button")}
            </Button>
          }
        />
        <BackupCard
          title={t("import")}
          description={t("settings_import_desc")}
          action={importTrigger(
            <Button variant="outline" size="sm">
              {t("settings_import_button")}
            </Button>,
          )}
        />
      </SimpleGrid>

      <Flex
        mt="8"
        p="5"
        gap="6"
        align="center"
        justify="space-between"
        borderWidth="1px"
        borderColor="red.muted"
        borderRadius="lg"
      >
        <Box>
          <Text fontWeight="semibold" color="fg.error">
            {t("settings_reset_title")}
          </Text>
          <Text fontSize="sm" color="fg.muted" mt="1">
            {t("settings_reset_desc")}
          </Text>
        </Box>
        <Button
          variant="outline"
          colorPalette="red"
          size="sm"
          flexShrink={0}
          onClick={handleReset}
          data-testid="SettingsRefreshBtn"
        >
          {t("settings_reset_button")}
        </Button>
      </Flex>
    </>
  );
}

function BackupCard({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action: React.ReactNode;
}) {
  return (
    <Flex
      direction="column"
      align="flex-start"
      p="5"
      borderWidth="1px"
      borderRadius="lg"
    >
      <Text fontWeight="semibold">{title}</Text>
      <Text fontSize="sm" color="fg.muted" mt="1" mb="4" flex="1">
        {description}
      </Text>
      {action}
    </Flex>
  );
}
