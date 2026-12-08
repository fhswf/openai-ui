import React from "react";
import { Field, Input, Stack } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { useGlobal } from "../../context";
import { defaultVectorStoreBaseUrl } from "../../context/initState";
import { useOptions } from "../../hooks";

export function ConnectionSection() {
  const { t } = useTranslation();
  const { options } = useGlobal();
  const { openai } = options;
  const { setModel } = useOptions();

  return (
    <Stack gap="6">
      <Field.Root>
        <Field.Label>{t("api_base_url")}</Field.Label>
        <Input
          value={openai.baseUrl}
          placeholder="Api Base Url"
          onChange={(ev) => setModel({ baseUrl: ev.target.value })}
          data-testid="ApiBaseURLInput"
        />
        <Field.HelperText>{t("api_base_url_help")}</Field.HelperText>
      </Field.Root>

      <Field.Root>
        <Field.Label>{t("api_key")}</Field.Label>
        <Input
          value={openai.apiKey}
          onChange={(ev) => setModel({ apiKey: ev.target.value })}
          type="password"
          data-testid="APIKeyInput"
        />
        <Field.HelperText>{t("api_key_help")}</Field.HelperText>
      </Field.Root>

      <Field.Root>
        <Field.Label>{t("vector_store_base_url")}</Field.Label>
        <Input
          value={openai.vectorStoreBaseUrl ?? defaultVectorStoreBaseUrl}
          placeholder={defaultVectorStoreBaseUrl}
          onChange={(ev) => setModel({ vectorStoreBaseUrl: ev.target.value })}
          data-testid="VectorStoreBaseURLInput"
        />
        <Field.HelperText>{t("vector_store_base_url_help")}</Field.HelperText>
      </Field.Root>

      <Field.Root>
        <Field.Label>{t("organization_id")}</Field.Label>
        <Input
          value={openai.organizationId}
          placeholder="OpenAI Organization ID"
          onChange={(ev) => setModel({ organizationId: ev.target.value })}
          data-testid="APIOrganisationIDInput"
        />
        <Field.HelperText>{t("organization_id_help")}</Field.HelperText>
      </Field.Root>
    </Stack>
  );
}
