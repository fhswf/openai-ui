import React, { useEffect, useRef, useState } from "react";
import { Button, Dialog, Field, Text, Textarea } from "@chakra-ui/react";
import { APIError } from "openai";
import { useTranslation } from "react-i18next";
import { toaster } from "../../../components/ui/toaster";
import { useGlobal } from "../../context";
import { useSkills } from "../../hooks";
import { generateSkill } from "../../service/generateSkill";
import { prepareNewSkill, SkillImportError } from "../../utils/skillImport";
import { useSettingsNavigation } from "../SettingsNavigationContext";

/** i18n-Schlüssel für Titel und Beschreibung der Fehlermeldung. */
function errorKeys(error: unknown): [title: string, description: string] {
  if (error instanceof APIError && error.status === 401) {
    return ["login_required", "settings_skill_generate_login"];
  }
  return [
    "settings_skill_generate_failed",
    error instanceof SkillImportError
      ? `settings_skill_import_error_${error.code}`
      : "settings_skill_generate_failed_desc",
  ];
}

/** Schickt den Wunsch ans Modell, speichert den Skill und öffnet ihn. */
function useSkillGenerator(gptId: string | undefined, onDone: () => void) {
  const { t } = useTranslation();
  const { options } = useGlobal();
  const { push } = useSettingsNavigation();
  const library = useSkills();
  // Während der Anfrage kann der Sync Skills ändern. Darum danach den neuesten
  // Stand verwenden, sonst würden diese Änderungen überschrieben.
  const latestLibrary = useRef(library);
  useEffect(() => {
    latestLibrary.current = library;
  });

  const request = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);

  const cancel = () => {
    request.current?.abort();
    request.current = null;
    setBusy(false);
  };
  // Auch abbrechen, wenn die Einstellungen geschlossen werden.
  useEffect(() => () => request.current?.abort(), []);

  const generate = async (text: string) => {
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    try {
      const content = await generateSkill(options, text, controller.signal);
      const { skills, addSkill } = latestLibrary.current;
      const skill = prepareNewSkill(content, skills, t("skill_default_name"));
      const skillId = addSkill({ ...skill, gptId });
      onDone();
      push({ kind: "skill", skillId });
    } catch (error) {
      if (controller.signal.aborted) return;
      console.error("Could not generate skill: %o", error);
      const [title, description] = errorKeys(error);
      toaster.create({
        title: t(title),
        description: t(description),
        type: "error",
        duration: 6000,
      });
    } finally {
      // Nach einem Abbruch kann schon eine neue Anfrage laufen.
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  };

  return { busy, generate, cancel };
}

interface SkillGenerateDialogProps {
  /** GPT, für das der neue Skill gleich aktiviert wird. */
  gptId?: string;
  open: boolean;
  onOpenChange: React.Dispatch<boolean>;
}

/** Fragt, was der Skill können soll, und lässt ihn vom Modell schreiben. */
export function SkillGenerateDialog({
  gptId,
  open,
  onOpenChange,
}: SkillGenerateDialogProps) {
  const { t } = useTranslation();
  const [text, setText] = useState("");
  const { busy, generate, cancel } = useSkillGenerator(gptId, () => {
    setText("");
    onOpenChange(false);
  });
  const close = () => {
    cancel();
    onOpenChange(false);
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(event) => {
        if (!event.open) close();
      }}
      size="md"
    >
      <Dialog.Backdrop />
      <Dialog.Positioner>
        <Dialog.Content data-testid="SkillGenerateDialog">
          <Dialog.Header>
            <Dialog.Title>{t("settings_skill_generate")}</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>
            <Field.Root>
              <Field.Label>{t("settings_skill_generate_label")}</Field.Label>
              <Textarea
                minH="7rem"
                resize="vertical"
                placeholder={t("settings_skill_generate_placeholder")}
                value={text}
                disabled={busy}
                onChange={(event) => {
                  setText(event.target.value);
                }}
                data-testid="SkillGenerateInput"
              />
            </Field.Root>
            <Text fontSize="sm" color="fg.muted" mt="3">
              {t("settings_skill_generate_help")}
            </Text>
          </Dialog.Body>
          <Dialog.Footer>
            <Button variant="outline" onClick={close}>
              {t("cancel")}
            </Button>
            <Button
              colorPalette="blue"
              loading={busy}
              loadingText={t("settings_skill_generate_busy")}
              disabled={text.trim() === ""}
              onClick={() => {
                void generate(text.trim());
              }}
              data-testid="SkillGenerateSubmitBtn"
            >
              {t("settings_skill_generate_submit")}
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Positioner>
    </Dialog.Root>
  );
}
