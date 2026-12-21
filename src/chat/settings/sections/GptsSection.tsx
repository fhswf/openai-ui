import React from "react";
import { GptEditor } from "../gpts/GptEditor";
import { GptList } from "../gpts/GptList";
import { SkillEditor } from "../skills/SkillEditor";
import { SkillList } from "../skills/SkillList";
import { activeGptId, activeSkillId } from "../settingsNavigation";
import { useSettingsNavigation } from "../SettingsNavigationContext";

/** Eigene GPTs und Skills: beide Listen oder die Bearbeiten-Ansicht. */
export function GptsSection() {
  const { stack } = useSettingsNavigation();
  const gptId = activeGptId(stack);
  const skillId = activeSkillId(stack);
  // Zuerst der Skill: Er kann aus einem GPT heraus geöffnet sein.
  if (skillId) return <SkillEditor skillId={skillId} />;
  return gptId ? (
    <GptEditor gptId={gptId} />
  ) : (
    <>
      <GptList />
      <SkillList />
    </>
  );
}
