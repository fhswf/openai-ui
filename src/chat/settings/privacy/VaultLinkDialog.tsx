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

/** Verknüpft den Tresor mit einer anderen Website (Anfrage- und Antwortcode). */
export function VaultLinkDialog({ vault }: { vault: ZkVault }) {
  const {
    busy,
    credentials,
    activeCredentialId,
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
    credentialName,
    setCredentialName,
  } = vault;

  return (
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
                    : "zk_storage_link_target_title",
                )}
              </Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              {vaultLinkMode === "destination" ? (
                <Stack gap="4" align="stretch">
                  <Text>{t("zk_storage_link_target_help")}</Text>
                  <Field.Root>
                    <Field.Label>
                      {t("zk_storage_link_request_code")}
                    </Field.Label>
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
                    <Field.Label>
                      {t("zk_storage_link_response_code")}
                    </Field.Label>
                    <Input
                      value={vaultLinkResponseCode}
                      onChange={(event) => {
                        setVaultLinkResponseCode(event.target.value);
                      }}
                      aria-label={t("zk_storage_link_response_code")}
                    />
                  </Field.Root>
                  <Field.Root>
                    <Field.Label>
                      {t("zk_storage_passkey_name_label")}
                    </Field.Label>
                    <Input
                      maxLength={80}
                      value={credentialName}
                      onChange={(event) => {
                        setCredentialName(event.target.value);
                      }}
                      placeholder={t("zk_storage_passkey_name_placeholder")}
                    />
                  </Field.Root>
                </Stack>
              ) : (
                <Stack gap="4" align="stretch">
                  <Text>{t("zk_storage_link_source_help")}</Text>
                  <Field.Root>
                    <Field.Label>
                      {t("zk_storage_link_request_code")}
                    </Field.Label>
                    <Input
                      value={vaultLinkRequestCode}
                      onChange={(event) => {
                        updateVaultLinkRequestCode(event.target.value);
                      }}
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
                      onValueChange={(event) => {
                        setVaultLinkSourceCredentialId(event.value);
                      }}
                    >
                      <Stack gap="2">
                        {credentials.length > 0 ? (
                          credentials.map((credential) => (
                            <Radio
                              key={credential.credentialId}
                              value={credential.credentialId}
                            >
                              {credential.name}
                            </Radio>
                          ))
                        ) : activeCredentialId ? (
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
                        onClick={() =>
                          void copyVaultLinkCode(vaultLinkOutputCode)
                        }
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
  );
}
