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
import type { TFunction } from "i18next";
import {
  useSettingsNavigation,
  type SettingsNavigation,
} from "../SettingsNavigationContext";
import {
  privacyStateOf,
  type PrivacyAction,
  type PrivacyState,
  type PrivacyStatus,
} from "./privacyState";
import type { ZkVault } from "./useZkVault";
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
  const mobile = useSettingsNavigation().layout === "mobile";
  const state = privacyStateOf(useZkVaultContext());
  const { status, action, canDisable } = state;
  const { palette, icon: Icon } = STATUS_LOOKS.get(status) ?? UNAVAILABLE_LOOK;

  // Auf dem Desktop steht die Passkey-Liste direkt darunter – dort wird gewählt.
  const visibleAction =
    action?.kind === "choosePasskey" && !mobile ? null : action;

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
        <Text fontSize="sm">{describeStatus(state, t)}</Text>
      </Box>
      {(visibleAction !== null || canDisable) && (
        <PrivacyStatusActions action={visibleAction} canDisable={canDisable} />
      )}
    </Flex>
  );
}

/** Knöpfe rechts im Banner: Hauptaktion und „Ausschalten“. */
function PrivacyStatusActions({
  action,
  canDisable,
}: {
  action: PrivacyAction | null;
  canDisable: boolean;
}) {
  const { t } = useTranslation();
  const navigation = useSettingsNavigation();
  const vault = useZkVaultContext();
  const { busy, loadingAccountKey, toggleStorage } = vault;
  const disabled = busy || loadingAccountKey;

  return (
    <HStack
      gap="2"
      flexShrink={0}
      ms={navigation.layout === "mobile" ? "8" : "0"}
    >
      {action && (
        <Button
          size="sm"
          colorPalette="blue"
          disabled={disabled}
          loading={busy}
          onClick={() => {
            runPrivacyAction(action, vault, navigation);
          }}
          data-testid="settings-privacy-action"
        >
          {actionLabel(action, t)}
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
  );
}

function describeStatus(
  { status, action, activeCredential }: PrivacyState,
  t: TFunction,
): string {
  if (status === "unlocked" && activeCredential) {
    return t("settings_privacy_unlocked_with", { name: activeCredential.name });
  }
  if (status === "locked" && action?.kind === "setUp") {
    return t("settings_privacy_status_setup_desc");
  }
  return t(`settings_privacy_status_${status}_desc`);
}

function actionLabel(action: PrivacyAction, t: TFunction): string {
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
}

function runPrivacyAction(
  action: PrivacyAction,
  { toggleStorage, unlock }: ZkVault,
  { push }: SettingsNavigation,
) {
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
}
