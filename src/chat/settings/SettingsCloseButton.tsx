import React from "react";
import { CloseButton } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { useSettingsNavigation } from "./SettingsNavigationContext";

export function SettingsCloseButton() {
  const { t } = useTranslation();
  const { close } = useSettingsNavigation();

  return (
    <CloseButton
      aria-label={t("Close")}
      onClick={close}
      data-testid="SettingsCloseBtn"
    />
  );
}
