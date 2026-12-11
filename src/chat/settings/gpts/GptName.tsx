import React from "react";
import { useTranslation } from "react-i18next";
import { useCustomGpts } from "../../hooks";
import { nonEmpty } from "../../utils/text";

/** Name eines GPTs (z. B. als Seitentitel); folgt Umbenennungen sofort. */
export function GptName({ gptId }: { gptId: string }) {
  const { t } = useTranslation();
  const { customGpts } = useCustomGpts();
  const name = customGpts.find((gpt) => gpt.id === gptId)?.name;
  return <>{nonEmpty(name) ?? t("custom_gpt_default_name")}</>;
}
