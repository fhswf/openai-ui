import type { IconType } from "react-icons";
import {
  LuBot,
  LuDownload,
  LuLink,
  LuLock,
  LuPaperclip,
  LuSlidersVertical,
} from "react-icons/lu";
import type { SettingsSection } from "./settingsNavigation";

export interface SettingsSectionMeta {
  labelKey: string;
  descriptionKey: string;
  icon: IconType;
  /** Farbe der Icon-Kachel auf der mobilen Startseite. */
  tileColor: string;
}

export const settingsSectionMeta: Record<SettingsSection, SettingsSectionMeta> =
  {
    general: {
      labelKey: "settings_section_general",
      descriptionKey: "settings_section_general_desc",
      icon: LuSlidersVertical,
      tileColor: "gray.600",
    },
    connection: {
      labelKey: "settings_section_connection",
      descriptionKey: "settings_section_connection_desc",
      icon: LuLink,
      tileColor: "blue.600",
    },
    privacy: {
      labelKey: "settings_section_privacy",
      descriptionKey: "settings_section_privacy_desc",
      icon: LuLock,
      tileColor: "green.600",
    },
    gpts: {
      labelKey: "settings_section_gpts",
      descriptionKey: "settings_section_gpts_desc",
      icon: LuBot,
      tileColor: "orange.600",
    },
    attachments: {
      labelKey: "settings_section_attachments",
      descriptionKey: "settings_section_attachments_desc",
      icon: LuPaperclip,
      tileColor: "cyan.600",
    },
    backup: {
      labelKey: "settings_section_backup",
      descriptionKey: "settings_section_backup_desc",
      icon: LuDownload,
      tileColor: "gray.500",
    },
  };

/**
 * Gruppen für Sidebar (mit Trennlinie dazwischen) und mobile Startseite
 * (eigene Kachel-Gruppe je Eintrag).
 */
export const settingsSectionGroups: SettingsSection[][] = [
  ["general", "connection"],
  ["privacy", "gpts", "attachments"],
  ["backup"],
];
