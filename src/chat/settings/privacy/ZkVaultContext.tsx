import React, { createContext, useContext } from "react";
import { MasterKeyBackupDialog } from "./MasterKeyBackupDialog";
import { PasskeyRegistrationDialog } from "./PasskeyRegistrationDialog";
import { useZkVault, type ZkVault } from "./useZkVault";
import { VaultLinkDialog } from "./VaultLinkDialog";

const ZkVaultContext = createContext<ZkVault | null>(null);

/**
 * Hält den Zustand des verschlüsselten Speichers für den ganzen Einstellungsdialog.
 * Mobil liegen die Passkeys auf einer eigenen Unterseite: Ohne diesen gemeinsamen
 * Zustand würde jeder Seitenwechsel den Schlüssel neu laden und offene Dialoge schließen.
 */
export function ZkVaultProvider({ children }: { children: React.ReactNode }) {
  const vault = useZkVault();

  return (
    <ZkVaultContext.Provider value={vault}>
      {children}
      <VaultLinkDialog vault={vault} />
      <MasterKeyBackupDialog vault={vault} />
      <PasskeyRegistrationDialog vault={vault} />
    </ZkVaultContext.Provider>
  );
}

export function useZkVaultContext(): ZkVault {
  const vault = useContext(ZkVaultContext);
  if (!vault) {
    throw new Error("useZkVaultContext must be used inside ZkVaultProvider");
  }
  return vault;
}
