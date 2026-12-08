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
import { Radio, RadioGroup } from "../components/ui/radio";
import { Switch } from "../components/ui/switch";
import {
  DISCOVERABLE_PASSKEY,
  useZkVault,
} from "./settings/privacy/useZkVault";

export function ZeroKnowledgeStorageSetting() {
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
    registrationMode,
    closeRegistration,
    credentialName,
    setCredentialName,
    authorizationCredentialId,
    setAuthorizationCredentialId,
    registerCredential,
    vaultLinkMode,
    closeVaultLink,
    vaultLinkTarget,
    vaultLinkResponseCode,
    setVaultLinkResponseCode,
    vaultLinkRequestCode,
    updateVaultLinkRequestCode,
    vaultLinkRequestedOrigin,
    vaultLinkSourceCredentialId,
    setVaultLinkSourceCredentialId,
    vaultLinkOutputCode,
    copyVaultLinkCode,
    createVaultLink,
    finishVaultLink,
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
  } = useZkVault();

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

      <Dialog.Root
        open={vaultLinkMode !== null}
        onOpenChange={(event) => {
          if (!event.open) closeVaultLink();
        }}
        closeOnEscape={!busy}
        closeOnInteractOutside={!busy}
        size="lg"
      >
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content>
              <Dialog.Header>
                <Dialog.Title>
                  {t(
                    vaultLinkMode === "source"
                      ? "zk_storage_link_source_title"
                      : "zk_storage_link_target_title"
                  )}
                </Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                {vaultLinkMode === "destination" ? (
                  <Stack gap="4" align="stretch">
                    <Text>{t("zk_storage_link_target_help")}</Text>
                    <Field.Root>
                      <Field.Label>{t("zk_storage_link_request_code")}</Field.Label>
                      <Input
                        readOnly
                        value={vaultLinkTarget?.requestCode ?? ""}
                        aria-label={t("zk_storage_link_request_code")}
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={!vaultLinkTarget || busy}
                        onClick={() =>
                          vaultLinkTarget &&
                          void copyVaultLinkCode(vaultLinkTarget.requestCode)
                        }
                      >
                        {t("zk_storage_link_copy_code")}
                      </Button>
                    </Field.Root>
                    <Field.Root>
                      <Field.Label>{t("zk_storage_link_response_code")}</Field.Label>
                      <Input
                        value={vaultLinkResponseCode}
                        onChange={(event) =>
                          setVaultLinkResponseCode(event.target.value)
                        }
                        aria-label={t("zk_storage_link_response_code")}
                      />
                    </Field.Root>
                    <Field.Root>
                      <Field.Label>{t("zk_storage_passkey_name_label")}</Field.Label>
                      <Input
                        maxLength={80}
                        value={credentialName}
                        onChange={(event) => setCredentialName(event.target.value)}
                        placeholder={t("zk_storage_passkey_name_placeholder")}
                      />
                    </Field.Root>
                  </Stack>
                ) : (
                  <Stack gap="4" align="stretch">
                    <Text>{t("zk_storage_link_source_help")}</Text>
                    <Field.Root>
                      <Field.Label>{t("zk_storage_link_request_code")}</Field.Label>
                      <Input
                        value={vaultLinkRequestCode}
                        onChange={(event) =>
                          updateVaultLinkRequestCode(event.target.value)
                        }
                        aria-label={t("zk_storage_link_request_code")}
                      />
                      {vaultLinkRequestedOrigin && (
                        <Field.HelperText>
                          {t("zk_storage_link_target_origin", {
                            origin: vaultLinkRequestedOrigin,
                          })}
                        </Field.HelperText>
                      )}
                    </Field.Root>
                    <Field.Root>
                      <Field.Label>
                        {t("zk_storage_confirm_with_passkey_label")}
                      </Field.Label>
                      <RadioGroup
                        value={vaultLinkSourceCredentialId}
                        onValueChange={(event) =>
                          setVaultLinkSourceCredentialId(event.value)
                        }
                      >
                        <Stack gap="2">
                          {credentials.length > 0
                            ? credentials.map((credential) => (
                                <Radio
                                  key={credential.credentialId}
                                  value={credential.credentialId}
                                >
                                  {credential.name}
                                </Radio>
                              ))
                            : activeCredentialId ? (
                                <Radio value={activeCredentialId}>
                                  {t("zk_storage_passkey_on_this_site")}
                                </Radio>
                              ) : (
                                <Radio value={DISCOVERABLE_PASSKEY}>
                                  {t("zk_storage_choose_passkey")}
                                </Radio>
                              )}
                        </Stack>
                      </RadioGroup>
                    </Field.Root>
                    {vaultLinkOutputCode && (
                      <Field.Root>
                        <Field.Label>
                          {t("zk_storage_link_response_code")}
                        </Field.Label>
                        <Input readOnly value={vaultLinkOutputCode} />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void copyVaultLinkCode(vaultLinkOutputCode)}
                        >
                          {t("zk_storage_link_copy_code")}
                        </Button>
                      </Field.Root>
                    )}
                  </Stack>
                )}
              </Dialog.Body>
              <Dialog.Footer>
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={closeVaultLink}
                >
                  {t("zk_storage_cancel")}
                </Button>
                {vaultLinkMode === "destination" ? (
                  <Button
                    disabled={
                      busy ||
                      !vaultLinkTarget ||
                      !credentialName.trim() ||
                      !vaultLinkResponseCode.trim()
                    }
                    loading={busy}
                    onClick={() => void finishVaultLink()}
                  >
                    {busy
                      ? t("zk_storage_registering_passkey")
                      : t("zk_storage_register_passkey")}
                  </Button>
                ) : (
                  <Button
                    disabled={
                      busy ||
                      !vaultLinkRequestCode.trim() ||
                      !vaultLinkRequestedOrigin ||
                      !vaultLinkSourceCredentialId
                    }
                    loading={busy}
                    onClick={() => void createVaultLink()}
                  >
                    {t("zk_storage_link_prepare_response")}
                  </Button>
                )}
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>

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

      <Dialog.Root
        open={registrationMode !== null}
        onOpenChange={(event) => {
          if (!event.open) closeRegistration();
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
                  {registrationMode === "additional"
                    ? t("zk_storage_add_passkey_title")
                    : t("zk_storage_register_passkey_title")}
                </Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                <Field.Root>
                  <Field.Label>{t("zk_storage_passkey_name_label")}</Field.Label>
                  <Input
                    autoFocus
                    maxLength={80}
                    value={credentialName}
                    onChange={(event) => setCredentialName(event.target.value)}
                    placeholder={t("zk_storage_passkey_name_placeholder")}
                  />
                  <Field.HelperText>
                    {t(
                      registrationMode === "additional"
                        ? "zk_storage_add_passkey_confirmation_help"
                        : "zk_storage_passkey_name_help"
                    )}
                  </Field.HelperText>
                </Field.Root>
                {registrationMode === "additional" && (
                  <Field.Root mt="4">
                    <Field.Label>
                      {t("zk_storage_confirm_with_passkey_label")}
                    </Field.Label>
                    <RadioGroup
                      value={authorizationCredentialId}
                      onValueChange={(event) =>
                        setAuthorizationCredentialId(event.value)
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
                      </Stack>
                    </RadioGroup>
                  </Field.Root>
                )}
              </Dialog.Body>
              <Dialog.Footer>
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={closeRegistration}
                >
                  {t("zk_storage_cancel")}
                </Button>
                <Button
                  disabled={
                    busy ||
                    !credentialName.trim() ||
                    (registrationMode === "additional" &&
                      !authorizationCredentialId)
                  }
                  loading={busy}
                  onClick={() => void registerCredential()}
                >
                  {busy
                    ? t("zk_storage_registering_passkey")
                    : t("zk_storage_register_passkey")}
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </Field.Root>
  );
}
