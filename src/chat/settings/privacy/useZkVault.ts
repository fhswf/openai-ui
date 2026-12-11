import { useEffect, useMemo, useState } from "react";
import { t } from "i18next";
import { toaster } from "../../../components/ui/toaster";
import { useGlobal } from "../../context";
import { useOptions } from "../../hooks";
import {
  chatVault,
  VaultError,
  type VaultCredential,
  type VaultUserKey,
} from "../../service/chatVault";
import { nonEmpty } from "../../utils/text";
import {
  clearActiveCredentialId,
  clearPrivateKey,
  loadActiveCredentialId,
  loadPrivateKey,
  saveActiveCredentialId,
} from "../../utils/zeroKnowledgeKeystore";
import {
  completeVaultLink,
  createVaultLinkRequest,
  createVaultLinkResponse,
  enableZeroKnowledgeStorage,
  getZeroKnowledgeStorageErrorKey,
  isPrivateKeyForUser,
  registerAdditionalPasskey,
  exportVaultMasterKeyBackup,
  restoreVaultMasterKeyBackup,
  getVaultLinkRequestOrigin,
  type VaultLinkTarget,
} from "../../utils/zeroKnowledgeStorage";

/**
 * Zustand und Aktionen des verschlüsselten Chat-Speichers (Zero Knowledge).
 * Enthält keine Oberfläche: die Datenschutz-Seite und ihre Dialoge lesen von hier.
 */
export type KeyStatus = "idle" | "checking" | "unlocked" | "locked";
type RegistrationMode = "initial" | "additional" | null;
type VaultLinkMode = "destination" | "source" | null;
type MasterKeyBackupMode = "export" | "import" | null;
export const DISCOVERABLE_PASSKEY = "__discoverable_passkey__";

function getCredentials(key: VaultUserKey | null): VaultCredential[] {
  if (!key) return [];
  if (key.credentials) return key.credentials;
  if (!key.credentialId) return [];
  return [
    {
      credentialId: key.credentialId,
      name:
        nonEmpty(key.credentialName) ?? t("zk_storage_default_passkey_name"),
      createdAt: "",
    },
  ];
}

export function useZkVault() {
  const { options, user } = useGlobal();
  const { setGeneral } = useOptions();
  // Ältere gespeicherte Einstellungen kennen diese Felder evtl. noch nicht.
  const enabled = Boolean(options.general.zkStorage);
  const lazyHistory = Boolean(options.general.zkLazyHistory);
  const userIdentity = user?.affiliations?.["fh-swf.de"]
    ? user?.sub ?? user?.id ?? user?.email ?? null
    : null;
  const [busy, setBusy] = useState(false);
  const [keyStatus, setKeyStatus] = useState<KeyStatus>("idle");
  const [vaultKey, setVaultKey] = useState<VaultUserKey | null>(null);
  const [loadingAccountKey, setLoadingAccountKey] = useState(false);
  const [registrationMode, setRegistrationMode] =
    useState<RegistrationMode>(null);
  const [credentialName, setCredentialName] = useState("");
  const [authorizationCredentialId, setAuthorizationCredentialId] =
    useState("");
  const [activeCredentialId, setActiveCredentialId] = useState<string | null>(
    null
  );
  const [editingCredentialId, setEditingCredentialId] = useState<string | null>(
    null
  );
  const [editingCredentialName, setEditingCredentialName] = useState("");
  const [vaultLinkMode, setVaultLinkMode] = useState<VaultLinkMode>(null);
  const [vaultLinkTarget, setVaultLinkTarget] =
    useState<VaultLinkTarget | null>(null);
  const [vaultLinkRequestCode, setVaultLinkRequestCode] = useState("");
  const [vaultLinkResponseCode, setVaultLinkResponseCode] = useState("");
  const [vaultLinkOutputCode, setVaultLinkOutputCode] = useState("");
  const [vaultLinkRequestedOrigin, setVaultLinkRequestedOrigin] = useState("");
  const [vaultLinkSourceCredentialId, setVaultLinkSourceCredentialId] =
    useState("");
  const [masterKeyBackupMode, setMasterKeyBackupMode] =
    useState<MasterKeyBackupMode>(null);
  const [masterKeyBackupPassword, setMasterKeyBackupPassword] = useState("");
  const [masterKeyBackupConfirmation, setMasterKeyBackupConfirmation] =
    useState("");
  const [masterKeyBackupFile, setMasterKeyBackupFile] = useState<File | null>(
    null
  );
  const [masterKeyBackupCredentialId, setMasterKeyBackupCredentialId] =
    useState("");

  const credentials = useMemo(() => getCredentials(vaultKey), [vaultKey]);

  const markActiveCredential = (credentialId: string) => {
    setActiveCredentialId(credentialId);
    void saveActiveCredentialId(credentialId).catch((error: unknown) => {
      console.warn("Could not save the active passkey indicator:", error);
    });
  };

  useEffect(() => {
    if (!userIdentity) {
      setVaultKey(null);
      setKeyStatus("idle");
      setActiveCredentialId(null);
      setLoadingAccountKey(false);
      return;
    }

    let cancelled = false;
    setLoadingAccountKey(true);
    setKeyStatus(enabled ? "checking" : "idle");
    chatVault
      .getMyKey()
      .then(async (key) => {
        const privateKey = enabled ? await loadPrivateKey() : null;
        const unlocked =
          enabled &&
          privateKey &&
          (await isPrivateKeyForUser(privateKey, key));
        let activeCredentialId: string | null = null;
        try {
          activeCredentialId = await loadActiveCredentialId();
        } catch (error) {
          console.warn("Could not load the active passkey indicator:", error);
        }
        const storedCredentialIsRegistered = getCredentials(key).some(
          (credential) => credential.credentialId === activeCredentialId
        ) || getCredentials(key).length === 0;
        if (!cancelled) {
          setVaultKey(key);
          setActiveCredentialId(
            storedCredentialIsRegistered ? activeCredentialId : null
          );
          if (enabled) setKeyStatus(unlocked ? "unlocked" : "locked");
          setLoadingAccountKey(false);
        }
      })
      .catch((error: unknown) => {
        if (!(error instanceof VaultError && error.status === 404)) {
          console.error("Could not inspect the encrypted chat key:", error);
        }
        if (!cancelled) {
          setVaultKey(null);
          if (enabled) setKeyStatus("locked");
          setLoadingAccountKey(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, userIdentity]);

  const openRegistration = (mode: Exclude<RegistrationMode, null>) => {
    setCredentialName("");
    setAuthorizationCredentialId(
      mode === "additional"
        ? vaultKey?.credentialId ?? credentials.at(0)?.credentialId ?? ""
        : ""
    );
    setRegistrationMode(mode);
  };

  const openVaultLinkDestination = async () => {
    setVaultLinkMode("destination");
    setVaultLinkTarget(null);
    setVaultLinkResponseCode("");
    setCredentialName("");
    setBusy(true);
    try {
      setVaultLinkTarget(await createVaultLinkRequest());
    } catch (error) {
      setVaultLinkMode(null);
      toaster.create({
        title: t("zk_storage_error"),
        description: error instanceof Error ? error.message : t("unknown_error"),
        duration: 8000,
        type: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const openVaultLinkSource = () => {
    setVaultLinkRequestCode("");
    setVaultLinkOutputCode("");
    setVaultLinkRequestedOrigin("");
    setCredentialName("");
    setVaultLinkSourceCredentialId(
      activeCredentialId ??
        credentials.at(0)?.credentialId ??
        DISCOVERABLE_PASSKEY
    );
    setVaultLinkMode("source");
  };

  const createVaultLink = async () => {
    if (!vaultLinkSourceCredentialId || !vaultLinkRequestCode.trim()) return;
    if (
      !vaultLinkRequestedOrigin ||
      !window.confirm(
        t("zk_storage_link_confirm", { origin: vaultLinkRequestedOrigin })
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      const output = await createVaultLinkResponse(
        vaultLinkRequestCode,
        vaultLinkSourceCredentialId === DISCOVERABLE_PASSKEY
          ? undefined
          : vaultLinkSourceCredentialId
      );
      setVaultLinkOutputCode(output);
      const updatedKey = await chatVault.getMyKey();
      setVaultKey(updatedKey);
      if (updatedKey.credentialId) markActiveCredential(updatedKey.credentialId);
      toaster.create({
        title: t("zk_storage_link_response_ready"),
        duration: 5000,
        type: "success",
      });
    } catch (error) {
      console.error("Could not prepare the vault link:", error);
      toaster.create({
        title: t("zk_storage_error"),
        description: error instanceof Error ? error.message : t("unknown_error"),
        duration: 8000,
        type: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const finishVaultLink = async () => {
    if (!vaultLinkTarget || !credentialName.trim() || !vaultLinkResponseCode.trim()) {
      return;
    }
    setBusy(true);
    try {
      const updatedKey = await completeVaultLink(
        user,
        credentialName,
        vaultLinkTarget,
        vaultLinkResponseCode
      );
      setVaultKey(updatedKey);
      if (updatedKey.credentialId) markActiveCredential(updatedKey.credentialId);
      setGeneral({ zkStorage: true });
      setKeyStatus("unlocked");
      setVaultLinkMode(null);
      setVaultLinkTarget(null);
      window.dispatchEvent(new Event("zk-storage-key-available"));
      toaster.create({
        title: t("zk_storage_passkey_added"),
        description: t("zk_storage_passkey_added_help"),
        duration: 6000,
        type: "success",
      });
    } catch (error) {
      console.error("Could not link this site to the chat vault:", error);
      toaster.create({
        title: t("zk_storage_error"),
        description: error instanceof Error ? error.message : t("unknown_error"),
        duration: 8000,
        type: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const closeRegistration = () => {
    if (!busy) setRegistrationMode(null);
  };

  const openMasterKeyBackup = (mode: Exclude<MasterKeyBackupMode, null>) => {
    setMasterKeyBackupPassword("");
    setMasterKeyBackupConfirmation("");
    setMasterKeyBackupFile(null);
    setMasterKeyBackupCredentialId(
      activeCredentialId ??
        credentials.at(0)?.credentialId ??
        DISCOVERABLE_PASSKEY
    );
    setMasterKeyBackupMode(mode);
  };

  const closeMasterKeyBackup = () => {
    if (busy) return;
    setMasterKeyBackupMode(null);
    setMasterKeyBackupPassword("");
    setMasterKeyBackupConfirmation("");
    setMasterKeyBackupFile(null);
  };

  const masterKeyBackupPasswordIsLongEnough =
    Array.from(masterKeyBackupPassword).length >= 16;

  const exportMasterKeyBackup = async () => {
    if (
      !masterKeyBackupPasswordIsLongEnough ||
      masterKeyBackupPassword !== masterKeyBackupConfirmation
    ) {
      return;
    }
    setBusy(true);
    try {
      const backup = await exportVaultMasterKeyBackup(
        masterKeyBackupPassword,
        masterKeyBackupCredentialId === DISCOVERABLE_PASSKEY
          ? undefined
          : masterKeyBackupCredentialId
      );
      const url = URL.createObjectURL(
        new Blob([backup], { type: "application/json" })
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = "openai-ui-master-key-backup.json";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);
      setMasterKeyBackupMode(null);
      setMasterKeyBackupPassword("");
      setMasterKeyBackupConfirmation("");
      toaster.create({
        title: t("zk_master_key_backup_exported"),
        duration: 6000,
        type: "success",
      });
    } catch (error) {
      console.error("Could not export the vault master key backup:", error);
      toaster.create({
        title: t("zk_storage_error"),
        description: error instanceof Error ? error.message : t("unknown_error"),
        duration: 8000,
        type: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const importMasterKeyBackup = async () => {
    if (!masterKeyBackupFile || !masterKeyBackupPasswordIsLongEnough) return;
    setBusy(true);
    try {
      if (masterKeyBackupFile.size > 128 * 1024) {
        throw new Error("The master key backup file is invalid or too large");
      }
      const updatedKey = await restoreVaultMasterKeyBackup(
        await masterKeyBackupFile.text(),
        masterKeyBackupPassword
      );
      await clearActiveCredentialId().catch((error: unknown) => {
        console.warn("Could not clear the active passkey indicator:", error);
      });
      setVaultKey(updatedKey);
      setActiveCredentialId(null);
      setGeneral({ zkStorage: true });
      setKeyStatus("unlocked");
      setMasterKeyBackupMode(null);
      setMasterKeyBackupPassword("");
      setMasterKeyBackupConfirmation("");
      setMasterKeyBackupFile(null);
      window.dispatchEvent(new Event("zk-storage-key-available"));
      toaster.create({
        title: t("zk_master_key_backup_restored"),
        description: t("zk_master_key_backup_restored_help"),
        duration: 7000,
        type: "success",
      });
    } catch (error) {
      console.error("Could not restore the vault master key backup:", error);
      toaster.create({
        title: t("zk_master_key_backup_restore_error"),
        description: error instanceof Error ? error.message : t("unknown_error"),
        duration: 8000,
        type: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const closeVaultLink = () => {
    if (busy) return;
    setVaultLinkMode(null);
    setVaultLinkTarget(null);
    setVaultLinkRequestCode("");
    setVaultLinkResponseCode("");
    setVaultLinkOutputCode("");
  };

  const updateVaultLinkRequestCode = (value: string) => {
    setVaultLinkRequestCode(value);
    try {
      setVaultLinkRequestedOrigin(getVaultLinkRequestOrigin(value));
    } catch {
      setVaultLinkRequestedOrigin("");
    }
  };

  const copyVaultLinkCode = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toaster.create({
        title: t("zk_storage_link_code_copied"),
        duration: 3000,
        type: "success",
      });
    } catch (error) {
      console.warn("Could not copy vault link code:", error);
    }
  };

  const registerCredential = async () => {
    const addingToExistingKey = registrationMode === "additional";
    setBusy(true);
    try {
      if (addingToExistingKey) {
        const updatedKey = await registerAdditionalPasskey(
          user,
          credentialName,
          authorizationCredentialId
        );
        setVaultKey(updatedKey);
        markActiveCredential(authorizationCredentialId);
      } else {
        const result = await enableZeroKnowledgeStorage(user, {
          credentialName,
        });
        setVaultKey(result.userKey);
        if (result.userKey.credentialId) {
          markActiveCredential(result.userKey.credentialId);
        }
        setGeneral({ zkStorage: true });
        setKeyStatus("unlocked");
      }
      setRegistrationMode(null);
      toaster.create({
        title: t(
          addingToExistingKey ? "zk_storage_passkey_added" : "zk_storage_enabled"
        ),
        description: t(
          addingToExistingKey
            ? "zk_storage_passkey_added_help"
            : "zk_storage_enabled_help"
        ),
        duration: 6000,
        type: "success",
      });
    } catch (error) {
      console.error("Could not register a passkey:", error);
      const errorKey = getZeroKnowledgeStorageErrorKey(error);
      toaster.create({
        title: t("zk_storage_error"),
        description:
          errorKey
            ? t(errorKey)
            : error instanceof Error
              ? error.message
              : t("unknown_error"),
        duration: 8000,
        type: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const unlock = async (credentialId: string) => {
    setBusy(true);
    try {
      const result = await enableZeroKnowledgeStorage(user, { credentialId });
      setVaultKey(result.userKey);
      markActiveCredential(credentialId);
      setGeneral({ zkStorage: true });
      setKeyStatus("unlocked");
      window.dispatchEvent(new Event("zk-storage-key-available"));
    } catch (error) {
      console.error("Could not unlock encrypted chat storage:", error);
      const errorKey = getZeroKnowledgeStorageErrorKey(error);
      toaster.create({
        title: t("zk_storage_error"),
        description:
          errorKey
            ? t(errorKey)
            : error instanceof Error
              ? error.message
              : t("unknown_error"),
        duration: 8000,
        type: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const renameCredential = async (credential: VaultCredential) => {
    const name = editingCredentialName.trim();
    if (!name) return;

    setBusy(true);
    try {
      const renamed = await chatVault.renameMyCredential(
        credential.credentialId,
        name
      );
      setVaultKey((current) => {
        if (!current) return current;
        const currentCredentials = getCredentials(current);
        const updatedCredentials = currentCredentials.map((item) =>
          item.credentialId === renamed.credentialId
            ? { ...item, name: renamed.credentialName }
            : item
        );
        return {
          ...current,
          credentialName:
            current.credentialId === renamed.credentialId
              ? renamed.credentialName
              : current.credentialName,
          credentials: updatedCredentials,
        };
      });
      setEditingCredentialId(null);
      toaster.create({
        title: t("zk_storage_passkey_renamed"),
        duration: 5000,
        type: "success",
      });
    } catch (error) {
      console.error("Could not rename a passkey:", error);
      toaster.create({
        title: t("zk_storage_error"),
        description: error instanceof Error ? error.message : t("unknown_error"),
        duration: 8000,
        type: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const deleteCredential = async (credential: VaultCredential) => {
    const confirmed = window.confirm(
      t("zk_storage_delete_passkey_confirm", { name: credential.name })
    );
    if (!confirmed) return;

    setBusy(true);
    try {
      await chatVault.deleteMyCredential(credential.credentialId);
      setVaultKey((current) => {
        if (!current) return current;
        const remainingCredentials = getCredentials(current).filter(
          (item) => item.credentialId !== credential.credentialId
        );
        const primaryCredential =
          remainingCredentials.find(
            (item) => item.credentialId === current.credentialId
          ) ?? remainingCredentials.at(0);
        return {
          ...current,
          credentialId: primaryCredential?.credentialId ?? current.credentialId,
          credentialName: primaryCredential?.name ?? current.credentialName,
          credentials: remainingCredentials,
        };
      });
      if (editingCredentialId === credential.credentialId) {
        setEditingCredentialId(null);
      }
      if (activeCredentialId === credential.credentialId) {
        void clearActiveCredentialId().catch((error: unknown) => {
          console.warn("Could not clear the active passkey indicator:", error);
        });
        setActiveCredentialId(null);
      }
      toaster.create({
        title: t("zk_storage_passkey_deleted"),
        description: t("zk_storage_passkey_deleted_help"),
        duration: 7000,
        type: "success",
      });
    } catch (error) {
      console.error("Could not delete a passkey:", error);
      toaster.create({
        title: t("zk_storage_error"),
        description: error instanceof Error ? error.message : t("unknown_error"),
        duration: 8000,
        type: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const setEmailDiscovery = async (enabled: boolean) => {
    setBusy(true);
    try {
      const result = await chatVault.setIdentityDisclosure(
        enabled ? "profile" : "subject"
      );
      setVaultKey((current) =>
        current ? { ...current, identityDisclosure: result.identityDisclosure } : current
      );
      toaster.create({
        title: t(
          enabled
            ? "zk_storage_email_discovery_enabled"
            : "zk_storage_email_discovery_disabled"
        ),
        duration: 5000,
        type: "success",
      });
    } catch (error) {
      console.error("Could not change email discovery:", error);
      toaster.create({
        title: t("zk_storage_error"),
        description: error instanceof Error ? error.message : t("unknown_error"),
        duration: 8000,
        type: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    const confirmed = window.confirm(t("zk_storage_disable_confirm"));
    if (!confirmed) return;

    setBusy(true);
    try {
      await clearPrivateKey();
      setGeneral({ zkStorage: false });
      setKeyStatus("idle");
      setActiveCredentialId(null);
      toaster.create({
        title: t("zk_storage_disabled"),
        description: t("zk_storage_disabled_help"),
        duration: 6000,
        type: "success",
      });
    } catch (error) {
      console.error("Could not disable encrypted chat storage:", error);
      toaster.create({
        title: t("zk_storage_error"),
        description: error instanceof Error ? error.message : t("unknown_error"),
        duration: 8000,
        type: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  /** Haupt-Schalter: aktivieren (neu, entsperren oder verbinden) oder deaktivieren. */
  const toggleStorage = (checked: boolean) => {
    if (!checked) {
      void disable();
      return;
    }
    if (!vaultKey) {
      openRegistration("initial");
    } else if (credentials.length === 0 && activeCredentialId) {
      void unlock(activeCredentialId);
    } else if (credentials.length === 0) {
      void openVaultLinkDestination();
    } else {
      setGeneral({ zkStorage: true });
    }
  };

  const setLazyHistory = (checked: boolean) => {
    setGeneral({ zkLazyHistory: checked });
  };

  return {
    // Status
    enabled,
    lazyHistory,
    userIdentity,
    busy,
    keyStatus,
    vaultKey,
    loadingAccountKey,
    credentials,
    activeCredentialId,
    // Aktionen auf der Seite
    toggleStorage,
    setLazyHistory,
    setEmailDiscovery,
    unlock,
    openRegistration,
    openMasterKeyBackup,
    openVaultLinkDestination,
    openVaultLinkSource,
    // Passkey umbenennen / löschen
    editingCredentialId,
    setEditingCredentialId,
    editingCredentialName,
    setEditingCredentialName,
    renameCredential,
    deleteCredential,
    // Dialog: Passkey registrieren
    registrationMode,
    closeRegistration,
    credentialName,
    setCredentialName,
    authorizationCredentialId,
    setAuthorizationCredentialId,
    registerCredential,
    // Dialog: Speicher mit anderer Website verbinden
    vaultLinkMode,
    closeVaultLink,
    vaultLinkTarget,
    vaultLinkResponseCode,
    setVaultLinkResponseCode,
    vaultLinkRequestCode,
    updateVaultLinkRequestCode,
    vaultLinkRequestedOrigin,
    vaultLinkSourceCredentialId,
    setVaultLinkSourceCredentialId,
    vaultLinkOutputCode,
    copyVaultLinkCode,
    createVaultLink,
    finishVaultLink,
    // Dialog: Master-Key sichern / wiederherstellen
    masterKeyBackupMode,
    closeMasterKeyBackup,
    masterKeyBackupCredentialId,
    setMasterKeyBackupCredentialId,
    masterKeyBackupPassword,
    setMasterKeyBackupPassword,
    masterKeyBackupConfirmation,
    setMasterKeyBackupConfirmation,
    masterKeyBackupFile,
    setMasterKeyBackupFile,
    masterKeyBackupPasswordIsLongEnough,
    exportMasterKeyBackup,
    importMasterKeyBackup,
  };
}

export type ZkVault = ReturnType<typeof useZkVault>;
