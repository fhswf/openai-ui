import React from "react";
import { Button, Field, Input, Stack, Text } from "@chakra-ui/react";
import { t } from "i18next";
import { Radio, RadioGroup } from "../../../components/ui/radio";
import { DISCOVERABLE_PASSKEY, type ZkVault } from "./useZkVault";
import { VaultDialogFrame } from "./VaultDialogFrame";

/** Sichert den Master-Key passwortgeschützt als Datei oder stellt ihn daraus wieder her. */
export function MasterKeyBackupDialog({ vault }: { vault: ZkVault }) {
  const { busy, masterKeyBackupMode, closeMasterKeyBackup } = vault;
  const exporting = masterKeyBackupMode === "export";

  return (
    <VaultDialogFrame
      open={masterKeyBackupMode !== null}
      busy={busy}
      onClose={closeMasterKeyBackup}
      size="md"
      title={t(
        exporting
          ? "zk_master_key_backup_export_title"
          : "zk_master_key_backup_import_title",
      )}
      confirm={<MasterKeyBackupConfirmButton vault={vault} />}
    >
      {exporting ? (
        <MasterKeyExportFields vault={vault} />
      ) : (
        <MasterKeyImportFields vault={vault} />
      )}
    </VaultDialogFrame>
  );
}

/** Sichern braucht zweimal dasselbe Passwort, Wiederherstellen eine Datei. */
function MasterKeyBackupConfirmButton({ vault }: { vault: ZkVault }) {
  const {
    busy,
    masterKeyBackupMode,
    masterKeyBackupCredentialId,
    masterKeyBackupPassword,
    masterKeyBackupConfirmation,
    masterKeyBackupFile,
    masterKeyBackupPasswordIsLongEnough,
    exportMasterKeyBackup,
    importMasterKeyBackup,
  } = vault;

  if (masterKeyBackupMode === "export") {
    return (
      <Button
        disabled={
          busy ||
          !masterKeyBackupPasswordIsLongEnough ||
          masterKeyBackupPassword !== masterKeyBackupConfirmation ||
          !masterKeyBackupCredentialId
        }
        loading={busy}
        onClick={() => void exportMasterKeyBackup()}
      >
        {t("zk_master_key_backup_export")}
      </Button>
    );
  }

  return (
    <Button
      disabled={
        busy || !masterKeyBackupFile || !masterKeyBackupPasswordIsLongEnough
      }
      loading={busy}
      onClick={() => void importMasterKeyBackup()}
    >
      {t("zk_master_key_backup_import")}
    </Button>
  );
}

function MasterKeyExportFields({ vault }: { vault: ZkVault }) {
  const {
    masterKeyBackupPassword,
    setMasterKeyBackupPassword,
    masterKeyBackupConfirmation,
    setMasterKeyBackupConfirmation,
  } = vault;

  return (
    <Stack gap="4" align="stretch">
      <Text>{t("zk_master_key_backup_export_help")}</Text>
      <MasterKeyBackupPasskeyField vault={vault} />
      <Field.Root>
        <Field.Label>{t("zk_master_key_backup_password")}</Field.Label>
        <Input
          type="password"
          autoComplete="new-password"
          maxLength={1024}
          value={masterKeyBackupPassword}
          onChange={(event) => {
            setMasterKeyBackupPassword(event.target.value);
          }}
        />
        <Field.HelperText>
          {t("zk_master_key_backup_password_help")}
        </Field.HelperText>
      </Field.Root>
      <Field.Root>
        <Field.Label>{t("zk_master_key_backup_password_confirm")}</Field.Label>
        <Input
          type="password"
          autoComplete="new-password"
          maxLength={1024}
          value={masterKeyBackupConfirmation}
          onChange={(event) => {
            setMasterKeyBackupConfirmation(event.target.value);
          }}
        />
      </Field.Root>
    </Stack>
  );
}

/** Mit welchem Passkey die Sicherung verschlüsselt wird. */
function MasterKeyBackupPasskeyField({ vault }: { vault: ZkVault }) {
  const {
    credentials,
    masterKeyBackupCredentialId,
    setMasterKeyBackupCredentialId,
  } = vault;

  return (
    <Field.Root>
      <Field.Label>{t("zk_master_key_backup_passkey")}</Field.Label>
      <RadioGroup
        value={masterKeyBackupCredentialId}
        onValueChange={(event) => {
          setMasterKeyBackupCredentialId(event.value);
        }}
      >
        <Stack gap="2">
          {credentials.map((credential) => (
            <Radio
              key={credential.credentialId}
              value={credential.credentialId}
            >
              {credential.name}
            </Radio>
          ))}
          <Radio value={DISCOVERABLE_PASSKEY}>
            {t("zk_storage_discoverable_passkey")}
          </Radio>
        </Stack>
      </RadioGroup>
    </Field.Root>
  );
}

function MasterKeyImportFields({ vault }: { vault: ZkVault }) {
  const {
    masterKeyBackupPassword,
    setMasterKeyBackupPassword,
    setMasterKeyBackupFile,
  } = vault;

  return (
    <Stack gap="4" align="stretch">
      <Text>{t("zk_master_key_backup_import_help")}</Text>
      <Field.Root>
        <Field.Label>{t("zk_master_key_backup_file")}</Field.Label>
        <Input
          type="file"
          accept=".json,application/json"
          onChange={(event) => {
            setMasterKeyBackupFile(event.target.files?.[0] ?? null);
          }}
        />
      </Field.Root>
      <Field.Root>
        <Field.Label>{t("zk_master_key_backup_password")}</Field.Label>
        <Input
          type="password"
          autoComplete="current-password"
          maxLength={1024}
          value={masterKeyBackupPassword}
          onChange={(event) => {
            setMasterKeyBackupPassword(event.target.value);
          }}
        />
      </Field.Root>
    </Stack>
  );
}
