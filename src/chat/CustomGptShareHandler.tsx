import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { v7 as uuidv7 } from "uuid";
import { toaster } from "../components/ui/toaster";
import { useCustomGpts } from "./hooks/useCustomGpts";
import { CustomGptImportError } from "./utils/customGptTransfer";
import {
  CustomGptShareError,
  consumeCustomGptShareParams,
  redeemCustomGptShareLink,
  restorePendingCustomGptShare,
  type RedeemedCustomGpt,
} from "./service/customGptShare";
import { CustomGptSharePreview } from "./CustomGptSharePreview";
import { showCustomGptImportedToasts } from "./customGptImportToasts";

function shareErrorText(error: unknown): string {
  if (error instanceof CustomGptShareError) {
    return `custom_gpt_share_preview_error_${error.code}`;
  }
  if (error instanceof CustomGptImportError) {
    return `custom_gpt_import_error_${error.code}`;
  }
  return "unknown_error";
}

/**
 * Opens GPT share links: loads and decrypts the GPT, shows a preview and adds
 * it to the user's GPTs only after confirmation.
 */
export function CustomGptShareHandler() {
  const { t } = useTranslation();
  const { importCustomGpt } = useCustomGpts();
  const [preview, setPreview] = useState<RedeemedCustomGpt | null>(null);

  const addGpt = (shared: RedeemedCustomGpt) => {
    try {
      importCustomGpt(shared);
    } catch (error) {
      console.error("Could not add the shared GPT:", error);
      toaster.create({
        title: t("custom_gpt_import_failed"),
        description: t(shareErrorText(error)),
        type: "error",
        duration: 8000,
      });
      return;
    }
    showCustomGptImportedToasts(t, shared);
    setPreview(null);
  };

  useEffect(() => {
    restorePendingCustomGptShare();
    const params = consumeCustomGptShareParams();
    if (!params) return;
    redeemCustomGptShareLink(params.token, params.key, uuidv7())
      .then(setPreview)
      .catch((error: unknown) => {
        console.error("Could not open the shared GPT:", error);
        toaster.create({
          title: t("custom_gpt_share_preview_error"),
          description: t(shareErrorText(error)),
          type: "error",
          duration: 8000,
        });
      });
  }, [t]);

  if (!preview) return null;

  return (
    <CustomGptSharePreview
      preview={preview}
      onAdd={() => {
        addGpt(preview);
      }}
      onClose={() => {
        setPreview(null);
      }}
    />
  );
}
