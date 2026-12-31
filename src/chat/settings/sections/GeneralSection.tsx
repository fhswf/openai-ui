import React from "react";
import { createListCollection, Select } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { Switch } from "../../../components/ui/switch";
import { useGlobal } from "../../context";
import { useOptions } from "../../hooks";
import { languageOptions } from "../../utils/options";
import { useSettingsNavigation } from "../SettingsNavigationContext";
import { SettingRow, SettingsGroup, SettingsSegmented } from "../SettingsRows";

const languages = createListCollection({ items: languageOptions });

export function GeneralSection() {
  const { t } = useTranslation();
  const { options } = useGlobal();
  const { general } = options;
  const { setGeneral } = useOptions();

  const sendCommands = [
    { value: "ENTER", label: "Enter" },
    { value: "COMMAND_ENTER", label: t("settings_send_ctrl_enter") },
    { value: "ALT_ENTER", label: "Alt + Enter" },
  ];

  return (
    <SettingsGroup>
      <ThemeRow />

      <SettingRow
        label={t("language")}
        description={t("settings_language_desc")}
        control={<LanguageSelect />}
      />

      <SettingRow
        label={t("settings_send")}
        description={t("settings_send_desc")}
        wideControl
        control={
          <SettingsSegmented
            label={t("settings_send")}
            value={general.sendCommand}
            onChange={(sendCommand) => {
              setGeneral({ sendCommand });
            }}
            items={sendCommands}
          />
        }
      />

      <SettingRow
        label={t("settings_gravatar")}
        description={t("settings_gravatar_desc")}
        control={
          <Switch
            colorPalette="blue"
            checked={general.gravatar}
            onCheckedChange={(event) => {
              setGeneral({ gravatar: event.checked });
            }}
            inputProps={{ "aria-label": t("settings_gravatar") }}
          />
        }
      />
    </SettingsGroup>
  );
}

/** Hell, Dunkel oder wie das System. */
function ThemeRow() {
  const { t } = useTranslation();
  const { general } = useGlobal().options;
  const { setGeneral } = useOptions();
  const themes = [
    { value: "light", label: t("settings_theme_light") },
    { value: "dark", label: t("settings_theme_dark") },
    { value: "auto", label: t("settings_theme_auto") },
  ];

  return (
    <SettingRow
      label={t("settings_theme")}
      description={t("settings_theme_desc")}
      wideControl
      control={
        <SettingsSegmented
          label={t("settings_theme")}
          value={general.theme}
          onChange={(theme) => {
            setGeneral({ theme });
          }}
          items={themes}
          testIdPrefix="themeSelect"
        />
      }
    />
  );
}

/** Sprache der Oberfläche; die Namen stehen jeweils in der Sprache selbst. */
function LanguageSelect() {
  const { t } = useTranslation();
  const { options } = useGlobal();
  const { setGeneral } = useOptions();
  const { layout } = useSettingsNavigation();

  return (
    <Select.Root
      collection={languages}
      value={[options.general.language]}
      onValueChange={(details) => {
        setGeneral({ language: details.value[0] });
      }}
      size="sm"
      width={layout === "mobile" ? "36" : "48"}
      positioning={{ sameWidth: true }}
      data-testid="SetLanguageSelect"
    >
      <Select.HiddenSelect aria-label={t("language")} />
      <Select.Control>
        <Select.Trigger>
          <Select.ValueText />
        </Select.Trigger>
        <Select.IndicatorGroup>
          <Select.Indicator />
        </Select.IndicatorGroup>
      </Select.Control>
      {/* Ohne Portal: im Dialog würde dessen Fokus-Falle die Liste sonst sperren. */}
      <Select.Positioner>
        <Select.Content>
          {languageOptions.map((language) => (
            <Select.Item item={language} key={language.value}>
              {language.label}
              <Select.ItemIndicator />
            </Select.Item>
          ))}
        </Select.Content>
      </Select.Positioner>
    </Select.Root>
  );
}
