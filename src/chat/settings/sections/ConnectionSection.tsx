import React, { useState } from "react";
import { Box, Button, Collapsible, Input } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { LuChevronRight } from "react-icons/lu";
import { useGlobal } from "../../context";
import { defaultVectorStoreBaseUrl } from "../../context/initState";
import { useOptions } from "../../hooks";
import { useSettingsNavigation } from "../SettingsNavigationContext";
import { SettingsField, SettingsGroup } from "../SettingsRows";

export function ConnectionSection() {
  const { t } = useTranslation();
  const { options } = useGlobal();
  const { openai } = options;
  const { setModel } = useOptions();
  const { layout } = useSettingsNavigation();
  const mobile = layout === "mobile";

  // Wer hier schon etwas eingetragen hat, soll es beim Öffnen auch sehen.
  const hasAdvancedValues =
    Boolean(openai.organizationId) ||
    (openai.vectorStoreBaseUrl != null &&
      openai.vectorStoreBaseUrl !== defaultVectorStoreBaseUrl);
  const [advancedOpen, setAdvancedOpen] = useState(hasAdvancedValues);

  // Mobil sind die Felder in eine Kachel eingebettet und brauchen keinen eigenen Rahmen.
  const inputVariant = mobile ? "flushed" : "outline";

  return (
    <>
      <SettingsGroup variant="fields">
        <SettingsField
          label={t("api_base_url")}
          helperText={t("settings_api_base_url_help")}
        >
          <Input
            variant={inputVariant}
            value={openai.baseUrl}
            placeholder="https://api.openai.com/v1"
            onChange={(ev) => setModel({ baseUrl: ev.target.value })}
            data-testid="ApiBaseURLInput"
          />
        </SettingsField>
        <SettingsField
          label={t("api_key")}
          helperText={t("settings_api_key_help")}
        >
          <Input
            variant={inputVariant}
            type="password"
            autoComplete="off"
            value={openai.apiKey}
            onChange={(ev) => setModel({ apiKey: ev.target.value })}
            data-testid="APIKeyInput"
          />
        </SettingsField>
      </SettingsGroup>

      <Collapsible.Root
        open={advancedOpen}
        onOpenChange={(details) => setAdvancedOpen(details.open)}
      >
        <Collapsible.Trigger asChild>
          <Button
            variant="plain"
            colorPalette="blue"
            color="colorPalette.fg"
            px={mobile ? "1" : "0"}
            fontWeight="semibold"
            data-testid="settings-connection-advanced"
          >
            <Box
              as={LuChevronRight}
              aria-hidden
              transition="transform 0.15s"
              transform={advancedOpen ? "rotate(90deg)" : undefined}
            />
            {advancedOpen
              ? t("settings_advanced_hide")
              : t("settings_advanced_show")}
          </Button>
        </Collapsible.Trigger>
        <Collapsible.Content>
          <Box
            mt="2"
            {...(!mobile && {
              p: "4",
              bg: "bg",
              borderWidth: "1px",
              borderRadius: "lg",
            })}
          >
            <SettingsGroup variant="fields">
              <SettingsField
                label={t("organization_id")}
                helperText={t("settings_organization_id_help")}
              >
                <Input
                  variant={inputVariant}
                  value={openai.organizationId}
                  placeholder="org-…"
                  onChange={(ev) =>
                    setModel({ organizationId: ev.target.value })
                  }
                  data-testid="APIOrganisationIDInput"
                />
              </SettingsField>
              <SettingsField
                label={t("vector_store_base_url")}
                helperText={t("settings_vector_store_base_url_help")}
              >
                <Input
                  variant={inputVariant}
                  value={openai.vectorStoreBaseUrl ?? defaultVectorStoreBaseUrl}
                  placeholder={defaultVectorStoreBaseUrl}
                  onChange={(ev) =>
                    setModel({ vectorStoreBaseUrl: ev.target.value })
                  }
                  data-testid="VectorStoreBaseURLInput"
                />
              </SettingsField>
            </SettingsGroup>
          </Box>
        </Collapsible.Content>
      </Collapsible.Root>
    </>
  );
}
