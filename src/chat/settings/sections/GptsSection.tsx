import React from "react";
import { GptEditor } from "../gpts/GptEditor";
import { GptList } from "../gpts/GptList";
import { activeGptId } from "../settingsNavigation";
import { useSettingsNavigation } from "../SettingsNavigationContext";

/** Eigene GPTs: Liste oder – nach „Bearbeiten“ – die Bearbeiten-Ansicht. */
export function GptsSection() {
  const gptId = activeGptId(useSettingsNavigation().stack);
  return gptId ? <GptEditor gptId={gptId} /> : <GptList />;
}
