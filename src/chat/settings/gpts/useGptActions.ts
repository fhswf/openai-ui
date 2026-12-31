import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { CustomGpt } from "../../context/types";
import { useCustomGpts, useSkills } from "../../hooks";
import { useFileSearchRegistry } from "../../hooks/useFileSearchRegistry";
import {
  customGptExportFileName,
  serializeCustomGpt,
} from "../../utils/customGptTransfer";
import { listFileSearchStores } from "../../utils/fileSearch";
import { downloadJsonFile } from "../../utils/settings";

/**
 * Alles, was man mit einem einzelnen GPT tun kann.
 * Die Listenzeile (⋯-Menü) und die Bearbeiten-Ansicht teilen sich diese Aktionen.
 */
export function useGptActions(customGpt: CustomGpt) {
  const { t } = useTranslation();
  const {
    customGpts,
    updateCustomGpt,
    removeCustomGpt,
    duplicateCustomGpt,
    moveCustomGpt,
    defaultCustomGptId,
    setDefaultCustomGpt,
  } = useCustomGpts();
  const { skills } = useSkills();
  const { registry } = useFileSearchRegistry();
  const [shareOpen, setShareOpen] = useState(false);

  const index = customGpts.findIndex((gpt) => gpt.id === customGpt.id);
  const name = customGpt.name || t("custom_gpt_default_name");
  const isDefault = customGpt.id === defaultCustomGptId;

  const getExportData = () => {
    // Sammlungen werden nur mit Namen exportiert, als Hinweis für Empfänger.
    const knownStores = listFileSearchStores(registry.tools);
    const collectionNames = (customGpt.knowledgeStoreIds ?? []).flatMap((id) =>
      knownStores.filter((store) => store.id === id).map((store) => store.name),
    );
    return serializeCustomGpt(customGpt, collectionNames, new Date(), skills);
  };

  return {
    name,
    isFirst: index === 0,
    isLast: index === customGpts.length - 1,
    isDefault,
    shareOpen,
    setShareOpen,
    getExportData,
    exportGpt: () => {
      downloadJsonFile(
        customGptExportFileName(customGpt.name),
        JSON.stringify(getExportData(), null, 2),
      );
    },
    duplicate: () => {
      duplicateCustomGpt(customGpt.id);
    },
    moveUp: () => {
      moveCustomGpt(customGpt.id, "up");
    },
    moveDown: () => {
      moveCustomGpt(customGpt.id, "down");
    },
    toggleFavorite: () => {
      updateCustomGpt(customGpt.id, {
        favorite: customGpt.favorite ? undefined : true,
      });
    },
    setDefault: (enabled: boolean) => {
      setDefaultCustomGpt(enabled ? customGpt.id : undefined);
    },
    /** Fragt nach; gibt true zurück, wenn wirklich gelöscht wurde. */
    remove: () => {
      if (!window.confirm(t("settings_gpt_delete_confirm", { name }))) {
        return false;
      }
      removeCustomGpt(customGpt.id);
      return true;
    },
  };
}

export type GptActions = ReturnType<typeof useGptActions>;
