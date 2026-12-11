import React from "react";
import { Box, Button, Flex, HStack, Text } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import type { IconType } from "react-icons";
import {
  LuInfo,
  LuLoaderCircle,
  LuLock,
  LuLockOpen,
  LuShieldOff,
} from "react-icons/lu";
import { useSettingsNavigation } from "../SettingsNavigationContext";
import {
  privacyStateOf,
  type PrivacyAction,
  type PrivacyStatus,
} from "./privacyState";
import { useZkVaultContext } from "./ZkVaultContext";

interface StatusLook {
  palette: string;
  icon: IconType;
}

const UNAVAILABLE_LOOK: StatusLook = { palette: "gray", icon: LuInfo };

const STATUS_LOOKS = new Map<PrivacyStatus, StatusLook>([
  ["unavailable", UNAVAILABLE_LOOK],
  ["off", { palette: "gray", icon: LuShieldOff }],
  ["checking", { palette: "gray", icon: LuLoaderCircle }],
  ["unlocked", { palette: "green", icon: LuLockOpen }],
  ["locked", { palette: "orange", icon: LuLock }],
]);

/** Oben auf der Datenschutz-Seite: Zustand des Speichers und die passende Aktion. */
export function PrivacyStatusBanner() {
  const { t } = useTranslation();
  const { layout, push } = useSettingsNavigation();
  const mobile = layout === "mobile";
  const vault = useZkVaultContext();
  const { busy, loadingAccountKey, toggleStorage, unlock } = vault;

  const { status, action, canDisable, activeCredential } =
    privacyStateOf(vault);
  const { palette, icon: Icon } = STATUS_LOOKS.get(status) ?? UNAVAILABLE_LOOK;

  const description =
    status === "unlocked" && activeCredential
      ? t("settings_privacy_unlocked_with", { name: activeCredential.name })
      : status === "locked" && action?.kind === "setUp"
        ? t("settings_privacy_status_setup_desc")
        : t(`settings_privacy_status_${status}_desc`);

  const runAction = (action: PrivacyAction) => {
    switch (action.kind) {
      case "enable":
      case "setUp":
      case "connect":
        // toggleStorage entscheidet selbst: anlegen, entsperren oder verbinden.
        toggleStorage(true);
        break;
      case "unlock":
        void unlock(action.credential.credentialId);
        break;
      case "choosePasskey":
        push({ kind: "passkeys" });
        break;
    }
  };

  const actionLabel = (action: PrivacyAction) => {
    switch (action.kind) {
      case "enable":
        return t("settings_privacy_enable");
      case "setUp":
        return t("settings_privacy_set_up");
      case "connect":
        return t("settings_privacy_unlock");
      case "unlock":
        return t("zk_storage_unlock_with", { name: action.credential.name });
      case "choosePasskey":
        return t("settings_privacy_choose_passkey");
    }
  };

  // Auf dem Desktop steht die Passkey-Liste direkt darunter – dort wird gewählt.
  const visibleAction =
    action?.kind === "choosePasskey" && !mobile ? null : action;
  const disabled = busy || loadingAccountKey;

  return (
    <Flex
      colorPalette={palette}
      bg="colorPalette.subtle"
      color="colorPalette.fg"
      borderWidth={mobile ? 0 : "1px"}
      borderColor="colorPalette.muted"
      borderRadius={mobile ? "xl" : "lg"}
      px="4"
      py="3.5"
      gap="3"
      align="center"
      wrap="wrap"
      mb="6"
      data-testid="settings-privacy-status"
      data-status={status}
    >
      <Box
        fontSize="xl"
        flexShrink={0}
        animation={status === "checking" ? "spin" : undefined}
      >
        <Icon aria-hidden />
      </Box>
      <Box flex="1" minW="14rem">
        <Text fontSize={mobile ? "md" : "sm"} fontWeight="semibold">
          {t(`settings_privacy_status_${status}`)}
        </Text>
        <Text fontSize="sm">{description}</Text>
      </Box>
      {(visibleAction !== null || canDisable) && (
        <HStack gap="2" flexShrink={0} ms={mobile ? "8" : "0"}>
          {visibleAction && (
            <Button
              size="sm"
              colorPalette="blue"
              disabled={disabled}
              loading={busy}
              onClick={() => {
                runAction(visibleAction);
              }}
              data-testid="settings-privacy-action"
            >
              {actionLabel(visibleAction)}
            </Button>
          )}
          {canDisable && (
            <Button
              size="sm"
              variant="outline"
              bg="bg.panel"
              disabled={disabled}
              onClick={() => {
                toggleStorage(false);
              }}
              data-testid="settings-privacy-disable"
            >
              {t("settings_privacy_disable")}
            </Button>
          )}
        </HStack>
      )}
    </Flex>
  );
}
