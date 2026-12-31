import { useEffect, useState } from "react";
import { useBreakpointValue } from "@chakra-ui/react";
import { useGlobal } from "../context";
import {
  createSettingsStack,
  popPage,
  pushPage,
  type SettingsPage,
  type SettingsSection,
} from "./settingsNavigation";

export type SettingsLayout = "desktop" | "mobile";

/**
 * Seitenstapel und Layout des Einstellungsdialogs. Der Dialog erzeugt den Zustand
 * einmal und reicht ihn über den SettingsNavigationContext weiter.
 */
export function useSettingsNavigationState() {
  const { is, setIs } = useGlobal();
  const requestedSection = is.settingsSection;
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
  return {
    layout,
    stack,
    push: (page: SettingsPage) => {
      setStack((current) => pushPage(current, page));
    },
    pop: () => {
      setStack(popPage);
    },
    openSection: (section: SettingsSection) => {
      setStack(createSettingsStack(section));
    },
    close: () => {
      setIs({ config: false });
    },
  };
}
