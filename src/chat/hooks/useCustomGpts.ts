import { v7 as uuidv7 } from "uuid";
import { useTranslation } from "react-i18next";
import { useGlobal } from "../context";
import { OptionActionType } from "../context/types";
import type { CustomGpt, Skill } from "../context/types";
import { findCustomGptForChat } from "../utils/customGptSettings";
import {
  duplicateCustomGpt as insertCustomGptCopy,
  moveCustomGpt as moveCustomGptInList,
} from "../utils/customGpts";
import type { MoveDirection } from "../utils/customGpts";
import {
  mergeImportedSkills,
  type CustomGptImport,
} from "../utils/customGptTransfer";

/** The custom GPT of the chat that is currently open, if any. */
export function useActiveCustomGpt(): CustomGpt | undefined {
  const { options, chat, currentChat } = useGlobal();
  const activeChat = chat.at(currentChat);
  return activeChat ? findCustomGptForChat(options, activeChat) : undefined;
}

/** Read and change the user's custom GPTs stored in the general options. */
export function useCustomGpts() {
  const { options, setOptions } = useGlobal();
  const { t } = useTranslation();
  const customGpts: CustomGpt[] = Array.isArray(options.general.customGpts)
    ? options.general.customGpts
    : [];

  const saveCustomGpts = (nextCustomGpts: CustomGpt[]) => {
    setOptions({
      type: OptionActionType.GENERAL,
      data: { customGpts: nextCustomGpts },
    });
  };

  const updateCustomGpt = (id: string, update: Partial<CustomGpt>) => {
    saveCustomGpts(
      customGpts.map((customGpt) =>
        customGpt.id === id ? { ...customGpt, ...update } : customGpt,
      ),
    );
  };

  /** Returns the id of the new GPT, e.g. to open it right away. */
  const addCustomGpt = (): string => {
    const id = uuidv7();
    saveCustomGpts([
      ...customGpts,
      {
        id,
        name: t("custom_gpt_default_name"),
        systemPrompt: "",
        sharePurpose: "",
        shareTitle: "",
      },
    ]);
    return id;
  };

  const defaultCustomGptId = options.general.defaultCustomGptId;

  const removeCustomGpt = (id: string) => {
    setOptions({
      type: OptionActionType.GENERAL,
      data: {
        customGpts: customGpts.filter((customGpt) => customGpt.id !== id),
        // A deleted GPT can no longer be the default for sharing.
        ...(id === defaultCustomGptId ? { defaultCustomGptId: undefined } : {}),
      },
    });
  };

  /** Pass undefined to remove the default. */
  const setDefaultCustomGpt = (id: string | undefined) => {
    setOptions({
      type: OptionActionType.GENERAL,
      data: { defaultCustomGptId: id },
    });
  };

  /**
   * Adds an already checked GPT and its skills, e.g. from a file or a share
   * link. Throws a `CustomGptImportError` when the skills do not fit.
   */
  const importCustomGpt = ({ gpt, skills }: CustomGptImport) => {
    if (skills.length === 0) {
      saveCustomGpts([...customGpts, gpt]);
      return;
    }
    const currentLibrary: Skill[] = options.general.skills ?? [];
    const { library, skillIds } = mergeImportedSkills(
      currentLibrary,
      skills,
      uuidv7,
    );
    // One step, so the GPT never refers to skills that are not saved.
    setOptions({
      type: OptionActionType.GENERAL,
      data: {
        customGpts: [...customGpts, { ...gpt, skills: skillIds }],
        skills: library,
      },
    });
  };

  const duplicateCustomGpt = (id: string) => {
    saveCustomGpts(
      insertCustomGptCopy(
        customGpts,
        id,
        uuidv7(),
        t("custom_gpt_copy_suffix"),
      ),
    );
  };

  const moveCustomGpt = (id: string, direction: MoveDirection) => {
    const nextCustomGpts = moveCustomGptInList(customGpts, id, direction);
    if (nextCustomGpts !== customGpts) {
      saveCustomGpts(nextCustomGpts);
    }
  };

  return {
    customGpts,
    updateCustomGpt,
    addCustomGpt,
    removeCustomGpt,
    importCustomGpt,
    duplicateCustomGpt,
    moveCustomGpt,
    defaultCustomGptId,
    setDefaultCustomGpt,
  };
}
