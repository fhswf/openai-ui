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
  const { layout } = useSettingsNavigation();
  return layout === "mobile" ? <MobileBackup /> : <DesktopBackup />;
}

/** Fragt nach und setzt dann alles zurück. */
function useResetSettings() {
  const { t } = useTranslation();
  const { setState } = useGlobal();

  return () => {
    // Bisher wurde ohne Rückfrage alles gelöscht, auch alle Chats.
    if (!window.confirm(t("settings_reset_confirm"))) return;
    setState(initState);
  };
}

/** Öffnet beim Klick den Dateidialog des Browsers und spielt die Sicherung ein. */
function ImportSettingsTrigger({ children }: { children: React.ReactElement }) {
  const { t } = useTranslation();
  const { setState, setIs } = useGlobal();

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

  return (
    <FileUpload.Root
      accept={["application/json"]}
      onFileAccept={handleImport}
      w="auto"
    >
      <FileUpload.HiddenInput />
      <FileUpload.Trigger asChild>{children}</FileUpload.Trigger>
    </FileUpload.Root>
  );
}

function MobileBackup() {
  const { t } = useTranslation();
  const resetSettings = useResetSettings();

  return (
    <>
      <SettingsGroup footer={t("settings_backup_mobile_footer")}>
        <SettingsActionRow onClick={exportSettings}>
          {t("export_settings")}
        </SettingsActionRow>
        <ImportSettingsTrigger>
          <SettingsActionRow>{t("import_settings")}</SettingsActionRow>
        </ImportSettingsTrigger>
      </SettingsGroup>
      <SettingsGroup footer={t("settings_reset_desc")}>
        <SettingsActionRow
          tone="red"
          onClick={resetSettings}
          data-testid="SettingsRefreshBtn"
        >
          {t("settings_reset_all")}
        </SettingsActionRow>
      </SettingsGroup>
    </>
  );
}

function DesktopBackup() {
  const { t } = useTranslation();
  const resetSettings = useResetSettings();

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
          action={
            <ImportSettingsTrigger>
              <Button variant="outline" size="sm">
                {t("settings_import_button")}
              </Button>
            </ImportSettingsTrigger>
          }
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
          onClick={resetSettings}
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
