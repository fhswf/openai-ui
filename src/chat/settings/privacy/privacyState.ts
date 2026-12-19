import type { VaultCredential } from "../../service/chatVault";
import type { KeyStatus, ZkVault } from "./useZkVault";

/** Was das Status-Banner oben auf der Datenschutz-Seite zeigt. */
export type PrivacyStatus =
  | "unavailable" // kein Hochschulkonto: Funktion steht nicht zur Verfügung
  | "off"
  | "checking"
  | "unlocked"
  | "locked";

/** Die Hauptaktion im Banner – nur Aktionen, die es schon gab. */
export type PrivacyAction =
  | { kind: "enable" } // ausgeschaltet → einschalten
  | { kind: "setUp" } // eingeschaltet, aber das Konto hat noch keinen Speicher
  | { kind: "connect" } // Speicher da, aber kein Passkey für diese Website
  | { kind: "unlock"; credential: VaultCredential }
  | { kind: "choosePasskey" }; // mehrere Passkeys, keiner vorgemerkt

export interface PrivacyStateInput {
  userIdentity: string | null;
  enabled: boolean;
  keyStatus: KeyStatus;
  hasVault: boolean;
  credentials: VaultCredential[];
  activeCredentialId: string | null;
}

export interface PrivacyState {
  status: PrivacyStatus;
  action: PrivacyAction | null;
  /** Darf der Speicher hier ausgeschaltet werden? */
  canDisable: boolean;
  /** Passkey, mit dem dieses Gerät zuletzt entsperrt wurde. */
  activeCredential: VaultCredential | null;
}

export function getPrivacyState(input: PrivacyStateInput): PrivacyState {
  const activeCredential =
    input.credentials.find(
      (credential) => credential.credentialId === input.activeCredentialId,
    ) ?? null;
  const base = { action: null, canDisable: input.enabled, activeCredential };

  if (!input.userIdentity) {
    return { ...base, status: "unavailable", canDisable: false };
  }
  if (!input.enabled) {
    return { ...base, status: "off", action: { kind: "enable" } };
  }
  if (input.keyStatus === "unlocked") return { ...base, status: "unlocked" };
  if (input.keyStatus !== "locked") return { ...base, status: "checking" };

  return { ...base, status: "locked", action: lockedAction(input, activeCredential) };
}

/** Kurzform für Komponenten, die den Vault aus dem Context haben. */
export function privacyStateOf(vault: ZkVault): PrivacyState {
  return getPrivacyState({
    userIdentity: vault.userIdentity,
    enabled: vault.enabled,
    keyStatus: vault.keyStatus,
    hasVault: Boolean(vault.vaultKey),
    credentials: vault.credentials,
    activeCredentialId: vault.activeCredentialId,
  });
}

function lockedAction(
  input: PrivacyStateInput,
  activeCredential: VaultCredential | null,
): PrivacyAction {
  if (!input.hasVault) return { kind: "setUp" };
  if (input.credentials.length === 0) return { kind: "connect" };

  // Eindeutiger Kandidat: der zuletzt benutzte Passkey oder der einzige.
  const candidate =
    activeCredential ??
    (input.credentials.length === 1 ? input.credentials[0] : null);
  return candidate
    ? { kind: "unlock", credential: candidate }
    : { kind: "choosePasskey" };
}
