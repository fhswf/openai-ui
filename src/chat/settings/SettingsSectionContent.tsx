import React from "react";
import { ChatAttachmentManager } from "../ChatAttachmentManager";
import { CustomGptSettings } from "../CustomGptSettings";
import type { SettingsSection } from "./settingsNavigation";
import { BackupSection } from "./sections/BackupSection";
import { ConnectionSection } from "./sections/ConnectionSection";
import { GeneralSection } from "./sections/GeneralSection";
import { PrivacySection } from "./sections/PrivacySection";

/** Inhalt eines Bereichs – gleich für Desktop und mobil. */
export function SettingsSectionContent({
  section,
}: {
  section: SettingsSection;
}) {
  switch (section) {
    case "general":
      return <GeneralSection />;
    case "connection":
      return <ConnectionSection />;
    case "privacy":
      return <PrivacySection />;
    case "gpts":
      return <CustomGptSettings />;
    case "attachments":
      return <ChatAttachmentManager />;
    case "backup":
      return <BackupSection />;
  }
}
