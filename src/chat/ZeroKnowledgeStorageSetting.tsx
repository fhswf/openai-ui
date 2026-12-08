import React from "react";
import { Button, Field, Input, Stack, Text } from "@chakra-ui/react";
import { t } from "i18next";
import { Switch } from "../components/ui/switch";
import { MasterKeyBackupDialog } from "./settings/privacy/MasterKeyBackupDialog";
import { PasskeyRegistrationDialog } from "./settings/privacy/PasskeyRegistrationDialog";
import { useZkVault } from "./settings/privacy/useZkVault";
import { VaultLinkDialog } from "./settings/privacy/VaultLinkDialog";

export function ZeroKnowledgeStorageSetting() {
  const vault = useZkVault();
  const {
    enabled,
    lazyHistory,
    userIdentity,
    busy,
    keyStatus,
    vaultKey,
    loadingAccountKey,
    credentials,
    activeCredentialId,
    toggleStorage,
    setLazyHistory,
    setEmailDiscovery,
    unlock,
    openRegistration,
    openMasterKeyBackup,
    openVaultLinkDestination,
    openVaultLinkSource,
    editingCredentialId,
    setEditingCredentialId,
    editingCredentialName,
    setEditingCredentialName,
    renameCredential,
    deleteCredential,
  } = vault;

  return (
    <Field.Root mt="4" data-tour="encrypted-storage-setting">
      <Switch
        id="zk-storage"
        checked={enabled}
        disabled={busy || loadingAccountKey || !userIdentity}
        onChange={(event) => toggleStorage(event.target.checked)}
      >
        {t("zk_storage_label")}
      </Switch>
      <Field.HelperText>{t("zk_storage_help")}</Field.HelperText>
      {enabled && keyStatus === "checking" && (
        <Field.HelperText>{t("zk_storage_checking")}</Field.HelperText>
      )}
      {enabled && keyStatus === "unlocked" && (
        <Stack align="start" gap="1">
          <Field.HelperText>{t("zk_storage_unlocked")}</Field.HelperText>
          <Field.HelperText>
            {t("zk_storage_choose_other_passkey_help")}
          </Field.HelperText>
        </Stack>
      )}
      {enabled && keyStatus === "locked" && (
        <Field.HelperText>{t("zk_storage_locked_help")}</Field.HelperText>
      )}
      {enabled && (
        <Field.Root mt="3">
          <Switch
            id="zk-lazy-history"
            checked={lazyHistory}
            disabled={busy}
            onChange={(event) => setLazyHistory(event.target.checked)}
          >
            {t("zk_lazy_history_label")}
          </Switch>
          <Field.HelperText>{t("zk_lazy_history_help")}</Field.HelperText>
        </Field.Root>
      )}
      {vaultKey && keyStatus === "unlocked" && (
        <Field.Root mt="3">
          <Switch
            id="zk-email-discovery"
            checked={vaultKey.identityDisclosure === "profile"}
            disabled={busy}
            onChange={(event) => void setEmailDiscovery(event.target.checked)}
          >
            {t("zk_storage_email_discovery_label")}
          </Switch>
          <Field.HelperText>
            {t("zk_storage_email_discovery_help")}
          </Field.HelperText>
        </Field.Root>
      )}
      {vaultKey && (
        <Stack mt="3" align="start" gap="2" width="full">
          <Text fontWeight="semibold">{t("zk_master_key_backup_title")}</Text>
          <Field.HelperText>
            {t("zk_master_key_backup_help")}
          </Field.HelperText>
          <Stack direction="row" gap="2" wrap="wrap">
            <Button
              variant="outline"
              size="sm"
              disabled={busy || loadingAccountKey}
              onClick={() => openMasterKeyBackup("export")}
            >
              {t("zk_master_key_backup_export")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={busy || loadingAccountKey}
              onClick={() => openMasterKeyBackup("import")}
            >
              {t("zk_master_key_backup_import")}
            </Button>
          </Stack>
        </Stack>
      )}

      {vaultKey && (
        <Stack mt="3" align="start" gap="2" width="full">
          <Text fontWeight="semibold">{t("zk_storage_your_passkeys")}</Text>
          {credentials.length === 0 && (
            <Stack align="start" gap="2" width="full">
              <Field.HelperText>
                {t("zk_storage_no_passkey_for_site")}
              </Field.HelperText>
              <Button
                variant="outline"
                size="sm"
                disabled={busy || loadingAccountKey}
                loading={busy}
                onClick={() => void openVaultLinkDestination()}
              >
                {t("zk_storage_link_vault")}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={openVaultLinkSource}
              >
                {t("zk_storage_link_another_site")}
              </Button>
            </Stack>
          )}
          {credentials.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={openVaultLinkSource}
            >
              {t("zk_storage_link_another_site")}
            </Button>
          )}
          {credentials.map((credential) => (
            <Stack
              key={credential.credentialId}
              align="start"
              gap="0"
              borderWidth="1px"
              borderRadius="md"
              padding="2"
              width="full"
            >
              {editingCredentialId === credential.credentialId ? (
                <Stack align="start" gap="2" width="full">
                  <Input
                    maxLength={80}
                    value={editingCredentialName}
                    onChange={(event) =>
                      setEditingCredentialName(event.target.value)
                    }
                    aria-label={t("zk_storage_passkey_name_label")}
                  />
                  <Stack direction="row" gap="2">
                    <Button
                      size="sm"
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
                      onClick={() => setEditingCredentialId(null)}
                    >
                      {t("zk_storage_cancel")}
                    </Button>
                  </Stack>
                </Stack>
              ) : (
                <>
                  <Stack direction="row" align="center" gap="2">
                    <Text>{credential.name}</Text>
                    {activeCredentialId === credential.credentialId && (
                      <Text fontSize="sm" color="fg.muted">
                        {t("zk_storage_active_passkey")}
                      </Text>
                    )}
                  </Stack>
                  {credential.createdAt && (
                    <Text fontSize="sm" color="fg.muted">
                      {t("zk_storage_passkey_created", {
                        date: new Date(
                          credential.createdAt
                        ).toLocaleDateString(),
                      })}
                    </Text>
                  )}
                  {enabled && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => void unlock(credential.credentialId)}
                    >
                      {t("zk_storage_unlock_with", { name: credential.name })}
                    </Button>
                  )}
                  <Stack direction="row" gap="2" mt="2">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() => {
                        setEditingCredentialName(credential.name);
                        setEditingCredentialId(credential.credentialId);
                      }}
                    >
                      {t("zk_storage_rename_passkey")}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      colorPalette="red"
                      disabled={busy || !(credential.canDelete ?? credentials.length > 1)}
                      onClick={() => void deleteCredential(credential)}
                    >
                      {t("zk_storage_delete_passkey")}
                    </Button>
                  </Stack>
                </>
              )}
            </Stack>
          ))}
          {credentials.length === 1 && !credentials[0]?.canDelete && (
            <Field.HelperText>
              {t("zk_storage_last_credential_help")}
            </Field.HelperText>
          )}
          {keyStatus === "unlocked" && (
            credentials.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => openRegistration("additional")}
              >
                {t("zk_storage_add_passkey")}
              </Button>
            )
          )}
        </Stack>
      )}

      <VaultLinkDialog vault={vault} />
      <MasterKeyBackupDialog vault={vault} />
      <PasskeyRegistrationDialog vault={vault} />
    </Field.Root>
  );
}
