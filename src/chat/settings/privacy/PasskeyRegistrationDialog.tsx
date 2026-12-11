import React from "react";
import {
  Button,
  Dialog,
  Field,
  Input,
  Portal,
  Stack,
} from "@chakra-ui/react";
import { t } from "i18next";
import { Radio, RadioGroup } from "../../../components/ui/radio";
import type { ZkVault } from "./useZkVault";

/** Legt den ersten oder einen weiteren Passkey an. */
export function PasskeyRegistrationDialog({ vault }: { vault: ZkVault }) {
  const {
    busy,
    credentials,
    registrationMode,
    closeRegistration,
    credentialName,
    setCredentialName,
    authorizationCredentialId,
    setAuthorizationCredentialId,
    registerCredential,
  } = vault;

  return (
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
                  onChange={(event) => {
                    setCredentialName(event.target.value);
                  }}
                  placeholder={t("zk_storage_passkey_name_placeholder")}
                />
                <Field.HelperText>
                  {t(
                    registrationMode === "additional"
                      ? "zk_storage_add_passkey_confirmation_help"
                      : "zk_storage_passkey_name_help",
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
                    onValueChange={(event) => {
                      setAuthorizationCredentialId(event.value);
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
  );
}
