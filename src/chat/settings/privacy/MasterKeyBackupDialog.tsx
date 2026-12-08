import React from "react";
import {
  Button,
  Dialog,
  Field,
  Input,
  Portal,
  Stack,
  Text,
} from "@chakra-ui/react";
import { t } from "i18next";
import { Radio, RadioGroup } from "../../../components/ui/radio";
import { DISCOVERABLE_PASSKEY, type ZkVault } from "./useZkVault";

/** Sichert den Master-Key passwortgeschützt als Datei oder stellt ihn daraus wieder her. */
export function MasterKeyBackupDialog({ vault }: { vault: ZkVault }) {
  const {
    busy,
    credentials,
    masterKeyBackupMode,
    closeMasterKeyBackup,
    masterKeyBackupCredentialId,
    setMasterKeyBackupCredentialId,
    masterKeyBackupPassword,
    setMasterKeyBackupPassword,
    masterKeyBackupConfirmation,
    setMasterKeyBackupConfirmation,
    masterKeyBackupFile,
    setMasterKeyBackupFile,
    masterKeyBackupPasswordIsLongEnough,
    exportMasterKeyBackup,
    importMasterKeyBackup,
  } = vault;

  return (
    <Dialog.Root
      open={masterKeyBackupMode !== null}
      onOpenChange={(event) => {
        if (!event.open) closeMasterKeyBackup();
      }}
      closeOnEscape={!busy}
      closeOnInteractOutside={!busy}
      size="md"
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>
                {t(
                  masterKeyBackupMode === "export"
                    ? "zk_master_key_backup_export_title"
                    : "zk_master_key_backup_import_title"
                )}
              </Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              {masterKeyBackupMode === "export" ? (
                <Stack gap="4" align="stretch">
                  <Text>{t("zk_master_key_backup_export_help")}</Text>
                  <Field.Root>
                    <Field.Label>
                      {t("zk_master_key_backup_passkey")}
                    </Field.Label>
                    <RadioGroup
                      value={masterKeyBackupCredentialId}
                      onValueChange={(event) =>
                        setMasterKeyBackupCredentialId(event.value)
                      }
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
                  <Field.Root>
                    <Field.Label>
                      {t("zk_master_key_backup_password")}
                    </Field.Label>
                    <Input
                      type="password"
                      autoComplete="new-password"
                      maxLength={1024}
                      value={masterKeyBackupPassword}
                      onChange={(event) =>
                        setMasterKeyBackupPassword(event.target.value)
                      }
                    />
                    <Field.HelperText>
                      {t("zk_master_key_backup_password_help")}
                    </Field.HelperText>
                  </Field.Root>
                  <Field.Root>
                    <Field.Label>
                      {t("zk_master_key_backup_password_confirm")}
                    </Field.Label>
                    <Input
                      type="password"
                      autoComplete="new-password"
                      maxLength={1024}
                      value={masterKeyBackupConfirmation}
                      onChange={(event) =>
                        setMasterKeyBackupConfirmation(event.target.value)
                      }
                    />
                  </Field.Root>
                </Stack>
              ) : (
                <Stack gap="4" align="stretch">
                  <Text>{t("zk_master_key_backup_import_help")}</Text>
                  <Field.Root>
                    <Field.Label>{t("zk_master_key_backup_file")}</Field.Label>
                    <Input
                      type="file"
                      accept=".json,application/json"
                      onChange={(event) =>
                        setMasterKeyBackupFile(
                          event.target.files?.[0] ?? null
                        )
                      }
                    />
                  </Field.Root>
                  <Field.Root>
                    <Field.Label>
                      {t("zk_master_key_backup_password")}
                    </Field.Label>
                    <Input
                      type="password"
                      autoComplete="current-password"
                      maxLength={1024}
                      value={masterKeyBackupPassword}
                      onChange={(event) =>
                        setMasterKeyBackupPassword(event.target.value)
                      }
                    />
                  </Field.Root>
                </Stack>
              )}
            </Dialog.Body>
            <Dialog.Footer>
              <Button
                variant="outline"
                disabled={busy}
                onClick={closeMasterKeyBackup}
              >
                {t("zk_storage_cancel")}
              </Button>
              {masterKeyBackupMode === "export" ? (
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
              ) : (
                <Button
                  disabled={
                    busy ||
                    !masterKeyBackupFile ||
                    !masterKeyBackupPasswordIsLongEnough
                  }
                  loading={busy}
                  onClick={() => void importMasterKeyBackup()}
                >
                  {t("zk_master_key_backup_import")}
                </Button>
              )}
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
