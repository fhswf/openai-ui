import { createContext, useContext } from "react";
import type { useSettingsNavigationState } from "./useSettingsNavigationState";

/** Der Typ folgt der Implementierung im Hook, statt sie nachzuschreiben. */
export type SettingsNavigation = ReturnType<typeof useSettingsNavigationState>;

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
