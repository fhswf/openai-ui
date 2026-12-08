import React from "react";
import {
  createListCollection,
  Field,
  Select,
  Stack,
} from "@chakra-ui/react";
import { Trans, useTranslation } from "react-i18next";
import { Radio, RadioGroup } from "../../../components/ui/radio";
import { Switch } from "../../../components/ui/switch";
import { useGlobal } from "../../context";
import { useOptions } from "../../hooks";
import {
  languageOptions,
  sendCommandOptions,
  themeOptions,
} from "../../utils/options";

export function GeneralSection() {
  const { t } = useTranslation();
  const { options } = useGlobal();
  const { general } = options;
  const { setGeneral } = useOptions();

  return (
    <Stack gap="6">
      <Field.Root>
        <Field.Label>{t("theme_style")}</Field.Label>
        <RadioGroup
          value={general.theme}
          onValueChange={(ev) => setGeneral({ theme: ev.value })}
        >
          <Stack direction="row">
            {themeOptions.map((item) => (
              <Radio
                key={item.value}
                value={item.value}
                data-testid={"themeSelect" + item.value}
                onClick={() => {
                  setGeneral({ theme: item.value });
                }}
              >
                {item.label}
              </Radio>
            ))}
          </Stack>
        </RadioGroup>
        <Field.HelperText>{t("theme_help")}</Field.HelperText>
      </Field.Root>

      <Field.Root>
        <Field.Label>{t("send")}</Field.Label>
        <RadioGroup
          value={general.sendCommand}
          onValueChange={(ev) => setGeneral({ sendCommand: ev.value })}
        >
          <Stack direction="row">
            {sendCommandOptions.map((item) => (
              <Radio key={item.value} value={item.value}>
                {item.label}
              </Radio>
            ))}
          </Stack>
        </RadioGroup>
        <Field.HelperText>{t("send_help")}</Field.HelperText>
      </Field.Root>

      <Field.Root>
        <Select.Root
          collection={createListCollection({ items: languageOptions })}
          maxWidth="30em"
          onValueChange={(val) => setGeneral({ language: val.value })}
          data-testid="SetLanguageSelect"
        >
          <Select.Label>{t("language")}</Select.Label>
          <Select.Trigger>
            <Select.ValueText placeholder={general.language} />
          </Select.Trigger>
          <Select.Content>
            {languageOptions.map((language) => (
              <Select.Item item={language} key={language.value}>
                {language.label}
              </Select.Item>
            ))}
          </Select.Content>
        </Select.Root>
        <Field.HelperText>{t("language_help")}</Field.HelperText>
      </Field.Root>

      <Field.Root>
        <Switch
          id="gravatar"
          checked={general.gravatar}
          onCheckedChange={(event) => setGeneral({ gravatar: event.checked })}
        >
          {t("gravatar")}
        </Switch>
        <Field.HelperText>
          <Trans t={t}>help_gravatar</Trans>
        </Field.HelperText>
      </Field.Root>
    </Stack>
  );
}
