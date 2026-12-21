import { v7 as uuidv7 } from "uuid";
import { useTranslation } from "react-i18next";
import { useGlobal } from "../context";
import { OptionActionType } from "../context/types";
import type { CustomGpt, Skill } from "../context/types";
import {
  enableSkillForGpt,
  removeSkillFromGpts,
  uniqueSkillName,
} from "../utils/skills";

interface NewSkill extends Partial<Omit<Skill, "id">> {
  /** GPT that should use the new skill right away. */
  gptId?: string;
}

/** Read and change the user's skill library stored in the general options. */
export function useSkills() {
  const { options, setOptions } = useGlobal();
  const { t } = useTranslation();
  // Settings saved before skills existed have no library.
  const skills: Skill[] = options.general.skills ?? [];
  const customGpts: CustomGpt[] = options.general.customGpts ?? [];

  /**
   * Returns the id of the new skill, e.g. to open it right away. The name gets
   * a number when it is already taken.
   */
  const addSkill = ({
    gptId,
    name = "",
    ...content
  }: NewSkill = {}): string => {
    const id = uuidv7();
    const skill: Skill = {
      id,
      name: uniqueSkillName(
        name === "" ? t("skill_default_name") : name,
        skills.map((item) => item.name),
      ),
      description: content.description ?? "",
      instructions: content.instructions ?? "",
    };
    setOptions({
      type: OptionActionType.GENERAL,
      data: {
        skills: [...skills, skill],
        ...(gptId && { customGpts: enableSkillForGpt(customGpts, gptId, id) }),
      },
    });
    return id;
  };

  const updateSkill = (id: string, update: Partial<Omit<Skill, "id">>) => {
    setOptions({
      type: OptionActionType.GENERAL,
      data: {
        skills: skills.map((skill) =>
          skill.id === id ? { ...skill, ...update } : skill,
        ),
      },
    });
  };

  /** Deletes the skill and removes it from all GPTs in one step. */
  const removeSkill = (id: string) => {
    setOptions({
      type: OptionActionType.GENERAL,
      data: {
        skills: skills.filter((skill) => skill.id !== id),
        customGpts: removeSkillFromGpts(customGpts, id),
      },
    });
  };

  return { skills, addSkill, updateSkill, removeSkill };
}
