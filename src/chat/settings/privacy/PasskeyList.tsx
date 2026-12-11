import React from "react";
import {
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  Input,
  Text,
} from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { LuPlus } from "react-icons/lu";
import type { VaultCredential } from "../../service/chatVault";
import { SettingsGroup } from "../SettingsRows";
import { useSettingsNavigation } from "../SettingsNavigationContext";
import { privacyStateOf } from "./privacyState";
import { useZkVaultContext } from "./ZkVaultContext";

/** Passkeys des Kontos mit Umbenennen, Löschen und Entsperren. */
export function PasskeyList() {
  const { t } = useTranslation();
  const mobile = useSettingsNavigation().layout === "mobile";
  const vault = useZkVaultContext();
  const { vaultKey, credentials } = vault;

  if (!vaultKey) return null;

  // Auf dem Desktop steht das Banner direkt darüber. Führt sein Knopf schon zum
  // Verbinden dieser Website, wäre ein zweiter Knopf hier doppelt.
  // Mobil liegt die Liste auf einer eigenen Seite ohne Banner.
  const { action } = privacyStateOf(vault);
  const bannerConnects =
    !mobile && (action?.kind === "enable" || action?.kind === "connect");

  const lastCredentialLocked =
    credentials.length === 1 && !credentials[0]?.canDelete;

  return (
    <>
      {credentials.length === 0 ? (
        <Text fontSize="sm" color="fg.muted" mx={mobile ? "1" : "0"} mb="3">
          {t(
            bannerConnects
              ? "settings_privacy_no_passkey_short"
              : "settings_privacy_no_passkey",
          )}
        </Text>
      ) : (
        <SettingsGroup
          title={mobile ? undefined : t("settings_privacy_passkeys")}
          variant="card"
          footer={
            lastCredentialLocked
              ? t("zk_storage_last_credential_help")
              : undefined
          }
        >
          {credentials.map((credential) => (
            <PasskeyRow key={credential.credentialId} credential={credential} />
          ))}
        </SettingsGroup>
      )}
      <PasskeyListActions bannerConnects={bannerConnects} />
    </>
  );
}

/** Knöpfe unter der Liste: Website verbinden, Passkey hinzufügen, freigeben. */
function PasskeyListActions({ bannerConnects }: { bannerConnects: boolean }) {
  const { t } = useTranslation();
  const mobile = useSettingsNavigation().layout === "mobile";
  const {
    busy,
    loadingAccountKey,
    keyStatus,
    credentials,
    openRegistration,
    openVaultLinkDestination,
    openVaultLinkSource,
  } = useZkVaultContext();
  const canAdd = keyStatus === "unlocked" && credentials.length > 0;

  return (
    <HStack gap="2" wrap="wrap" mx={mobile ? "1" : "0"} mb="2">
      {credentials.length === 0 && !bannerConnects && (
        <Button
          size="sm"
          variant="outline"
          disabled={busy || loadingAccountKey}
          loading={busy}
          onClick={() => void openVaultLinkDestination()}
        >
          {t("zk_storage_link_vault")}
        </Button>
      )}
      {canAdd && (
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => {
            openRegistration("additional");
          }}
          data-testid="settings-privacy-add-passkey"
        >
          <LuPlus aria-hidden />
          {t("settings_privacy_add_passkey")}
        </Button>
      )}
      <Button
        size="sm"
        variant="ghost"
        disabled={busy}
        onClick={openVaultLinkSource}
      >
        {t("settings_privacy_link_site")}
      </Button>
    </HStack>
  );
}

function PasskeyRow({ credential }: { credential: VaultCredential }) {
  const { t } = useTranslation();
  const mobile = useSettingsNavigation().layout === "mobile";
  const { activeCredentialId, editingCredentialId } = useZkVaultContext();
  const isActive = credential.credentialId === activeCredentialId;

  if (editingCredentialId === credential.credentialId) {
    return <PasskeyRenameForm credential={credential} />;
  }

  return (
    <Flex
      direction={mobile ? "column" : "row"}
      align={mobile ? "stretch" : "center"}
      justify="space-between"
      gap={mobile ? "1" : "4"}
      px="4"
      py="3"
    >
      <Box minW="0">
        <HStack gap="2">
          <Text
            fontSize={mobile ? "md" : "sm"}
            fontWeight={mobile ? "normal" : "semibold"}
            truncate
          >
            {credential.name}
          </Text>
          {isActive && (
            <Badge
              size="sm"
              colorPalette="blue"
              title={t("zk_storage_active_passkey")}
            >
              {t("settings_privacy_active")}
            </Badge>
          )}
        </HStack>
        {credential.createdAt && (
          <Text fontSize="sm" color="fg.muted">
            {t("zk_storage_passkey_created", {
              date: new Date(credential.createdAt).toLocaleDateString(),
            })}
          </Text>
        )}
      </Box>
      <PasskeyRowButtons credential={credential} />
    </Flex>
  );
}

/** Entsperren, Umbenennen und Löschen eines Passkeys. */
function PasskeyRowButtons({ credential }: { credential: VaultCredential }) {
  const { t } = useTranslation();
  const mobile = useSettingsNavigation().layout === "mobile";
  const {
    busy,
    enabled,
    keyStatus,
    credentials,
    activeCredentialId,
    unlock,
    setEditingCredentialId,
    setEditingCredentialName,
    deleteCredential,
  } = useZkVaultContext();

  const isUnlockedHere =
    credential.credentialId === activeCredentialId && keyStatus === "unlocked";
  const canDelete = credential.canDelete ?? credentials.length > 1;

  return (
    <HStack gap="1" flexShrink={0} ms={mobile ? "-2.5" : "0"}>
      {enabled && !isUnlockedHere && (
        <Button
          size="sm"
          variant="ghost"
          colorPalette="blue"
          color="colorPalette.fg"
          disabled={busy}
          onClick={() => void unlock(credential.credentialId)}
        >
          {t("settings_privacy_unlock")}
        </Button>
      )}
      <Button
        size="sm"
        variant="ghost"
        disabled={busy}
        onClick={() => {
          setEditingCredentialName(credential.name);
          setEditingCredentialId(credential.credentialId);
        }}
      >
        {t("zk_storage_rename_passkey")}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        colorPalette="red"
        color="fg.error"
        disabled={busy || !canDelete}
        onClick={() => void deleteCredential(credential)}
      >
        {t("zk_storage_delete_passkey")}
      </Button>
    </HStack>
  );
}

/** Eingabefeld statt Zeile, solange ein Passkey umbenannt wird. */
function PasskeyRenameForm({ credential }: { credential: VaultCredential }) {
  const { t } = useTranslation();
  const {
    busy,
    editingCredentialName,
    setEditingCredentialName,
    setEditingCredentialId,
    renameCredential,
  } = useZkVaultContext();

  return (
    <Flex direction="column" gap="2" px="4" py="3">
      <Input
        size="sm"
        maxLength={80}
        autoFocus
        value={editingCredentialName}
        onChange={(event) => {
          setEditingCredentialName(event.target.value);
        }}
        aria-label={t("zk_storage_passkey_name_label")}
      />
      <HStack gap="2">
        <Button
          size="sm"
          colorPalette="blue"
          disabled={busy || !editingCredentialName.trim()}
          loading={busy}
          onClick={() => void renameCredential(credential)}
        >
          {t("zk_storage_save_name")}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => {
            setEditingCredentialId(null);
          }}
        >
          {t("zk_storage_cancel")}
        </Button>
      </HStack>
    </Flex>
  );
}
