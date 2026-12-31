import React from "react";
import { Button, Dialog, Portal } from "@chakra-ui/react";
import { t } from "i18next";

interface VaultDialogFrameProps {
  open: boolean;
  /** Läuft gerade eine Aktion, lässt sich der Dialog nicht wegklicken. */
  busy: boolean;
  onClose: () => void;
  size: "md" | "lg";
  title: React.ReactNode;
  /** Hauptknopf rechts neben „Abbrechen“. */
  confirm: React.ReactNode;
  children: React.ReactNode;
}

/** Gemeinsamer Rahmen der Tresor-Dialoge (Passkey, Website verbinden, Sicherung). */
export function VaultDialogFrame({
  open,
  busy,
  onClose,
  size,
  title,
  confirm,
  children,
}: VaultDialogFrameProps) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(event) => {
        if (!event.open) onClose();
      }}
      closeOnEscape={!busy}
      closeOnInteractOutside={!busy}
      size={size}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>{title}</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>{children}</Dialog.Body>
            <Dialog.Footer>
              <Button variant="outline" disabled={busy} onClick={onClose}>
                {t("zk_storage_cancel")}
              </Button>
              {confirm}
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
