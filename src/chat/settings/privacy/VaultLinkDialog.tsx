import React from "react";
import { Button, Field, Input, Stack, Text } from "@chakra-ui/react";
import { t } from "i18next";
import { Radio, RadioGroup } from "../../../components/ui/radio";
import { DISCOVERABLE_PASSKEY, type ZkVault } from "./useZkVault";
import { VaultDialogFrame } from "./VaultDialogFrame";

/** Verknüpft den Tresor mit einer anderen Website (Anfrage- und Antwortcode). */
export function VaultLinkDialog({ vault }: { vault: ZkVault }) {
  const { busy, vaultLinkMode, closeVaultLink } = vault;
  const destination = vaultLinkMode === "destination";

  return (
    <VaultDialogFrame
      open={vaultLinkMode !== null}
      busy={busy}
      onClose={closeVaultLink}
      size="lg"
      title={t(
        vaultLinkMode === "source"
          ? "zk_storage_link_source_title"
          : "zk_storage_link_target_title",
      )}
      confirm={<VaultLinkConfirmButton vault={vault} />}
    >
      {destination ? (
        <VaultLinkDestinationFields vault={vault} />
      ) : (
        <VaultLinkSourceFields vault={vault} />
      )}
    </VaultDialogFrame>
  );
}

/** Zielseite: Passkey anlegen. Quellseite: Antwortcode erzeugen. */
function VaultLinkConfirmButton({ vault }: { vault: ZkVault }) {
  const {
    busy,
    vaultLinkMode,
    vaultLinkTarget,
    vaultLinkResponseCode,
    vaultLinkRequestCode,
    vaultLinkRequestedOrigin,
    vaultLinkSourceCredentialId,
    createVaultLink,
    finishVaultLink,
    credentialName,
  } = vault;

  if (vaultLinkMode === "destination") {
    return (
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
    );
  }

  return (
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
  );
}

/** Diese Website soll verbunden werden: Anfragecode zeigen, Antwortcode eintragen. */
function VaultLinkDestinationFields({ vault }: { vault: ZkVault }) {
  const {
    busy,
    vaultLinkTarget,
    vaultLinkResponseCode,
    setVaultLinkResponseCode,
    copyVaultLinkCode,
    credentialName,
    setCredentialName,
  } = vault;

  return (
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
          onChange={(event) => {
            setVaultLinkResponseCode(event.target.value);
          }}
          aria-label={t("zk_storage_link_response_code")}
        />
      </Field.Root>
      <Field.Root>
        <Field.Label>{t("zk_storage_passkey_name_label")}</Field.Label>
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
  );
}

/** Eine andere Website fragt an: Anfragecode eintragen, Antwortcode erzeugen. */
function VaultLinkSourceFields({ vault }: { vault: ZkVault }) {
  const {
    vaultLinkRequestCode,
    updateVaultLinkRequestCode,
    vaultLinkRequestedOrigin,
    vaultLinkOutputCode,
    copyVaultLinkCode,
  } = vault;

  return (
    <Stack gap="4" align="stretch">
      <Text>{t("zk_storage_link_source_help")}</Text>
      <Field.Root>
        <Field.Label>{t("zk_storage_link_request_code")}</Field.Label>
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
      <VaultLinkSourcePasskeyField vault={vault} />
      {vaultLinkOutputCode && (
        <Field.Root>
          <Field.Label>{t("zk_storage_link_response_code")}</Field.Label>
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
  );
}

/** Mit welchem Passkey die Freigabe bestätigt wird. */
function VaultLinkSourcePasskeyField({ vault }: { vault: ZkVault }) {
  const {
    credentials,
    activeCredentialId,
    vaultLinkSourceCredentialId,
    setVaultLinkSourceCredentialId,
  } = vault;

  return (
    <Field.Root>
      <Field.Label>{t("zk_storage_confirm_with_passkey_label")}</Field.Label>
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
  );
}
