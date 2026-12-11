import React from "react";
import { Dialog, Portal } from "@chakra-ui/react";
import { useGlobal } from "../context";
import { useFeatureTour } from "../tours/FeatureTourContext";
import { SettingsNavigationContext } from "./SettingsNavigationContext";
import { useSettingsNavigationState } from "./useSettingsNavigationState";
import { SettingsDesktopLayout } from "./SettingsDesktopLayout";
import { SettingsMobileLayout } from "./SettingsMobileLayout";
import { ZkVaultProvider } from "./privacy/ZkVaultContext";

/** Einstellungen als Dialog: Desktop mit Sidebar, mobil als Seitenstapel. */
export function SettingsDialog() {
  const { is, setIs } = useGlobal();
  // Die Tour-Karte liegt außerhalb des Dialogs. Ein modaler Dialog sperrt dort
  // Klicks und Fokus – während einer Tour öffnet er sich darum nicht-modal.
  const tourActive = Boolean(useFeatureTour().activeGuide);

  return (
    <Dialog.Root
      open={Boolean(is.config)}
      onOpenChange={(event) => {
        setIs({ config: event.open });
      }}
      modal={!tourActive}
      lazyMount
      unmountOnExit
      placement="center"
      size={{ base: "full", md: "cover" }}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content
            maxW={{ md: "5xl" }}
            // Feste Höhe, damit das Fenster beim Wechsel der Bereiche nicht springt;
            // längere Bereiche scrollen innen.
            h={{ base: "100dvh", md: "min(56rem, 90vh)" }}
            // Die Größe "full" (mobil) setzt minH 100dvh und eckige Ecken. "cover"
            // setzt beides ab md nicht zurück – sonst bliebe der Dialog bildschirmhoch.
            minH={{ base: "100dvh", md: "auto" }}
            borderRadius={{ base: "0", md: "l3" }}
            bg="bg.panel"
            p="0"
            overflow="hidden"
            data-testid="settings-dialog"
          >
            <SettingsContent />
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}

function SettingsContent() {
  const navigation = useSettingsNavigationState();

  return (
    <SettingsNavigationContext.Provider value={navigation}>
      <ZkVaultProvider>
        {navigation.layout === "desktop" ? (
          <SettingsDesktopLayout />
        ) : (
          <SettingsMobileLayout />
        )}
      </ZkVaultProvider>
    </SettingsNavigationContext.Provider>
  );
}
