import { createContext, useContext } from "react";
import type {
  SettingsPage,
  SettingsSection,
  SettingsStack,
} from "./settingsNavigation";

export type SettingsLayout = "desktop" | "mobile";

export interface SettingsNavigation {
  layout: SettingsLayout;
  stack: SettingsStack;
  push: (page: SettingsPage) => void;
  pop: () => void;
  openSection: (section: SettingsSection) => void;
  close: () => void;
}

export const SettingsNavigationContext =
  createContext<SettingsNavigation | null>(null);

/** Zugriff auf den Seitenstapel aus jeder Komponente innerhalb des Dialogs. */
export function useSettingsNavigation(): SettingsNavigation {
  const navigation = useContext(SettingsNavigationContext);
  if (!navigation) {
    throw new Error(
      "useSettingsNavigation must be used inside the settings dialog",
    );
  }
  return navigation;
}
