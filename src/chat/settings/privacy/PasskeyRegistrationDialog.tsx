import React from "react";
import { Button, Field, Input, Stack } from "@chakra-ui/react";
import { t } from "i18next";
import { Radio, RadioGroup } from "../../../components/ui/radio";
import type { ZkVault } from "./useZkVault";
import { VaultDialogFrame } from "./VaultDialogFrame";

/** Legt den ersten oder einen weiteren Passkey an. */
export function PasskeyRegistrationDialog({ vault }: { vault: ZkVault }) {
  const {
    busy,
    registrationMode,
    closeRegistration,
    credentialName,
    setCredentialName,
  } = vault;
  const additional = registrationMode === "additional";

  return (
    <VaultDialogFrame
      open={registrationMode !== null}
      busy={busy}
      onClose={closeRegistration}
      size="md"
      title={
        additional
          ? t("zk_storage_add_passkey_title")
          : t("zk_storage_register_passkey_title")
      }
      confirm={<PasskeyRegistrationConfirmButton vault={vault} />}
    >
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
            additional
              ? "zk_storage_add_passkey_confirmation_help"
              : "zk_storage_passkey_name_help",
          )}
        </Field.HelperText>
      </Field.Root>
      {additional && <AuthorizationPasskeyField vault={vault} />}
    </VaultDialogFrame>
  );
}

function PasskeyRegistrationConfirmButton({ vault }: { vault: ZkVault }) {
  const {
    busy,
    registrationMode,
    credentialName,
    authorizationCredentialId,
    registerCredential,
  } = vault;

  return (
    <Button
      disabled={
        busy ||
        !credentialName.trim() ||
        (registrationMode === "additional" && !authorizationCredentialId)
      }
      loading={busy}
      onClick={() => void registerCredential()}
    >
      {busy
        ? t("zk_storage_registering_passkey")
        : t("zk_storage_register_passkey")}
    </Button>
  );
}

/** Ein weiterer Passkey muss mit einem vorhandenen bestätigt werden. */
function AuthorizationPasskeyField({ vault }: { vault: ZkVault }) {
  const {
    credentials,
    authorizationCredentialId,
    setAuthorizationCredentialId,
  } = vault;

  return (
    <Field.Root mt="4">
      <Field.Label>{t("zk_storage_confirm_with_passkey_label")}</Field.Label>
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
  );
}
