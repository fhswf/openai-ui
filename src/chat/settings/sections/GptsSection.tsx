import React from "react";
import { GptEditor } from "../gpts/GptEditor";
import { GptList } from "../gpts/GptList";
import { currentPage } from "../settingsNavigation";
import { useSettingsNavigation } from "../SettingsNavigationContext";

/** Eigene GPTs: Liste oder – nach „Bearbeiten“ – die Bearbeiten-Ansicht. */
export function GptsSection() {
  const page = currentPage(useSettingsNavigation().stack);
  return page.kind === "gpt" ? <GptEditor gptId={page.gptId} /> : <GptList />;
}
