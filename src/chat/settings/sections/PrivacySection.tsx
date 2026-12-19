import React from "react";
import { Box, Button, HStack, Text } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { Switch } from "../../../components/ui/switch";
import { PasskeyList } from "../privacy/PasskeyList";
import { PrivacyStatusBanner } from "../privacy/PrivacyStatusBanner";
import { useZkVaultContext } from "../privacy/ZkVaultContext";
import { SettingRow, SettingsGroup, SettingsLinkRow } from "../SettingsRows";
import { useSettingsNavigation } from "../SettingsNavigationContext";

/** Datenschutz & Speicher: Status, Passkeys, Optionen und Master-Key-Sicherung. */
export function PrivacySection() {
  const mobile = useSettingsNavigation().layout === "mobile";
  const { vaultKey } = useZkVaultContext();

  return (
    <Box data-tour="encrypted-storage-setting">
      <PrivacyStatusBanner />
      {/* Mobil: Passkeys auf eigener Unterseite, Master-Key als Zeilen. */}
      {vaultKey && (mobile ? <MobilePrivacyLinks /> : <PasskeyList />)}
      <PrivacyOptions />
      {vaultKey && !mobile && <MasterKeyBackupActions />}
    </Box>
  );
}

function MobilePrivacyLinks() {
  const { t } = useTranslation();
  const { push } = useSettingsNavigation();
  const { busy, loadingAccountKey, credentials, openMasterKeyBackup } =
    useZkVaultContext();
  const backupDisabled = busy || loadingAccountKey;

  return (
    <SettingsGroup>
      <SettingsLinkRow
        label={t("settings_privacy_passkeys")}
        description={t("settings_privacy_passkeys_desc")}
        value={credentials.length}
        onClick={() => {
          push({ kind: "passkeys" });
        }}
        data-testid="settings-privacy-passkeys"
      />
      <SettingsLinkRow
        label={t("settings_privacy_master_key_export")}
        description={t("settings_privacy_master_key_desc")}
        disabled={backupDisabled}
        onClick={() => {
          openMasterKeyBackup("export");
        }}
      />
      <SettingsLinkRow
        label={t("settings_privacy_master_key_import")}
        disabled={backupDisabled}
        onClick={() => {
          openMasterKeyBackup("import");
        }}
      />
    </SettingsGroup>
  );
}

/** Verlauf nachladen und E-Mail-Suche; nur sichtbar, wenn etwas davon passt. */
function PrivacyOptions() {
  const { t } = useTranslation();
  const {
    enabled,
    lazyHistory,
    busy,
    keyStatus,
    vaultKey,
    setLazyHistory,
    setEmailDiscovery,
  } = useZkVaultContext();
  const showEmailDiscovery = Boolean(vaultKey) && keyStatus === "unlocked";

  if (!enabled && !showEmailDiscovery) return null;

  return (
    <SettingsGroup title={t("settings_privacy_options")}>
      {enabled && (
        <SettingRow
          label={t("settings_privacy_lazy_history")}
          description={t("settings_privacy_lazy_history_desc")}
          control={
            <Switch
              colorPalette="blue"
              checked={lazyHistory}
              disabled={busy}
              onCheckedChange={(event) => {
                setLazyHistory(event.checked);
              }}
              inputProps={{
                "aria-label": t("settings_privacy_lazy_history"),
              }}
            />
          }
        />
      )}
      {showEmailDiscovery && (
        <SettingRow
          label={t("settings_privacy_email_discovery")}
          description={t("settings_privacy_email_discovery_desc")}
          control={
            <Switch
              colorPalette="blue"
              checked={vaultKey?.identityDisclosure === "profile"}
              disabled={busy}
              onCheckedChange={(event) => void setEmailDiscovery(event.checked)}
              inputProps={{
                "aria-label": t("settings_privacy_email_discovery"),
              }}
            />
          }
        />
      )}
    </SettingsGroup>
  );
}

/** Desktop: Master-Key sichern und wiederherstellen als eigener Abschnitt. */
function MasterKeyBackupActions() {
  const { t } = useTranslation();
  const { busy, loadingAccountKey, openMasterKeyBackup } = useZkVaultContext();
  const backupDisabled = busy || loadingAccountKey;

  return (
    <Box>
      <Text
        as="h3"
        fontSize="xs"
        fontWeight="semibold"
        textTransform="uppercase"
        letterSpacing="wider"
        color="fg.muted"
        mt="6"
        mb="2"
      >
        {t("settings_privacy_advanced")}
      </Text>
      <Text fontSize="sm" color="fg.muted" mb="3">
        {t("settings_privacy_master_key_desc")}
      </Text>
      <HStack gap="2" wrap="wrap">
        <Button
          size="sm"
          variant="outline"
          disabled={backupDisabled}
          onClick={() => {
            openMasterKeyBackup("export");
          }}
        >
          {t("settings_privacy_master_key_export")}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={backupDisabled}
          onClick={() => {
            openMasterKeyBackup("import");
          }}
        >
          {t("settings_privacy_master_key_import")}
        </Button>
      </HStack>
    </Box>
  );
}
