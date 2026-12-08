import type { TFunction } from "i18next";
import { toaster } from "../components/ui/toaster";
import type { CustomGptImport } from "./utils/customGptTransfer";

/**
 * Confirms an imported GPT (from a file or a share link). Collections are not
 * taken over, so their names are shown as a hint.
 */
export function showCustomGptImportedToasts(
  t: TFunction,
  { gpt, knowledge }: CustomGptImport,
) {
  toaster.create({
    title: t("custom_gpt_import_success", {
      name: gpt.name || t("custom_gpt_default_name"),
    }),
    type: "success",
    duration: 4000,
  });
  if (knowledge && knowledge.collectionNames.length > 0) {
    toaster.create({
      title: t("custom_gpt_import_knowledge_hint_title"),
      description: t("custom_gpt_import_knowledge_hint", {
        names: knowledge.collectionNames.join(", "),
      }),
      type: "info",
      duration: 10000,
    });
  }
}
