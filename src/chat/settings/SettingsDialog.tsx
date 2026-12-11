import React, { useEffect, useState } from "react";
import { Dialog, Portal, useBreakpointValue } from "@chakra-ui/react";
import { useGlobal } from "../context";
import { useFeatureTour } from "../tours/FeatureTourContext";
import {
  createSettingsStack,
  popPage,
  pushPage,
} from "./settingsNavigation";
import {
  SettingsLayout,
  SettingsNavigation,
  SettingsNavigationContext,
} from "./SettingsNavigationContext";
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
      open={Boolean(is?.config)}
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
  const { is, setIs } = useGlobal();
  const requestedSection = is?.settingsSection;
  const [stack, setStack] = useState(() =>
    createSettingsStack(requestedSection),
  );

  // Ein angefragter Bereich (Tour, Teilen-Dialog) ist ein einmaliger Auftrag:
  // Stapel neu aufbauen und den Auftrag wieder löschen.
  useEffect(() => {
    if (!requestedSection) return;
    setStack(createSettingsStack(requestedSection));
    setIs({ settingsSection: undefined });
    // setIs ist bei jedem Render neu; nur auf neue Aufträge reagieren.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedSection]);

  const layout: SettingsLayout =
    useBreakpointValue({ base: "mobile", md: "desktop" }, { ssr: false }) ??
    "mobile";

  // Bewusst ohne useMemo: setIs setzt `is` aus dem aktuellen Render zusammen.
  // Eine gemerkte Funktion würde später veraltete Werte zurückschreiben.
  const navigation: SettingsNavigation = {
    layout,
    stack,
    push: (page) => {
      setStack((current) => pushPage(current, page));
    },
    pop: () => {
      setStack(popPage);
    },
    openSection: (section) => {
      setStack(createSettingsStack(section));
    },
    close: () => {
      setIs({ config: false });
    },
  };

  return (
    <SettingsNavigationContext.Provider value={navigation}>
      <ZkVaultProvider>
        {layout === "desktop" ? (
          <SettingsDesktopLayout />
        ) : (
          <SettingsMobileLayout />
        )}
      </ZkVaultProvider>
    </SettingsNavigationContext.Provider>
  );
}
