import React from "react";
import {
  Box,
  Button,
  type ButtonProps,
  Field,
  Flex,
  Input,
  type InputProps,
  SegmentGroup,
  Stack,
  StackSeparator,
  Text,
} from "@chakra-ui/react";
import { LuChevronRight } from "react-icons/lu";
import { useSettingsNavigation } from "./SettingsNavigationContext";

interface SettingsGroupProps {
  /** Kleine Überschrift in Großbuchstaben über der Gruppe. */
  title?: string;
  /** Erklärung unter der Gruppe. */
  footer?: React.ReactNode;
  /**
   * "rows" (Standard): Zeilen mit Trennlinien.
   * "fields": Eingabefelder – auf dem Desktop nur mit Abstand, ohne Linien.
   * "card": Liste von Einträgen – auf dem Desktop mit Rahmen (mobil wie "rows").
   */
  variant?: "rows" | "fields" | "card";
  children: React.ReactNode;
}

/**
 * Zeilen mit Trennlinien.
 * Desktop: offene Liste. Mobil: weiße, abgerundete Kachel.
 */
export function SettingsGroup({
  title,
  footer,
  variant = "rows",
  children,
}: SettingsGroupProps) {
  const { layout } = useSettingsNavigation();
  const mobile = layout === "mobile";
  const plainFields = !mobile && variant === "fields";

  return (
    <Box mb={mobile ? "6" : "4"}>
      {title && (
        <Text
          as="h3"
          fontSize="xs"
          fontWeight="semibold"
          textTransform="uppercase"
          letterSpacing="wider"
          color="fg.muted"
          mx={mobile ? "1" : "0"}
          mt={mobile ? "0" : "6"}
          mb="2"
        >
          {title}
        </Text>
      )}
      <Stack
        gap={plainFields ? "5" : "0"}
        separator={
          plainFields ? undefined : <StackSeparator borderColor="border.muted" />
        }
        {...(mobile && {
          bg: "bg.panel",
          borderRadius: "xl",
          overflow: "hidden",
        })}
        {...(!mobile &&
          variant === "card" && {
            borderWidth: "1px",
            borderRadius: "lg",
          })}
      >
        {children}
      </Stack>
      {footer && (
        <Text fontSize="sm" color="fg.muted" mx={mobile ? "1" : "0"} mt="2">
          {footer}
        </Text>
      )}
    </Box>
  );
}

interface SettingRowProps {
  label: React.ReactNode;
  description?: React.ReactNode;
  /** Steuerelement rechts (Switch, Select, Segment-Schalter …). */
  control: React.ReactNode;
  /**
   * Breites Steuerelement (z. B. drei Segmente): auf dem Handy unter dem Text
   * statt daneben, damit nichts gequetscht wird.
   */
  wideControl?: boolean;
}

/** Eine Einstellung: links Titel und Beschreibung, rechts das Steuerelement. */
export function SettingRow({
  label,
  description,
  control,
  wideControl,
}: SettingRowProps) {
  const { layout } = useSettingsNavigation();
  const mobile = layout === "mobile";
  const controlBelow = mobile && wideControl;

  return (
    <Flex
      direction={controlBelow ? "column" : "row"}
      align={controlBelow ? "stretch" : "center"}
      justify="space-between"
      gap={controlBelow ? "3" : "6"}
      py={mobile ? "3" : "4"}
      px={mobile ? "4" : "0"}
      minH={mobile ? "52px" : undefined}
    >
      <Box minW="0">
        <Text
          fontSize={mobile ? "md" : "sm"}
          fontWeight={mobile ? "normal" : "semibold"}
        >
          {label}
        </Text>
        {description && (
          <Text fontSize="sm" color="fg.muted" mt="0.5">
            {description}
          </Text>
        )}
      </Box>
      <Box flexShrink={0}>{control}</Box>
    </Flex>
  );
}

interface SettingsFieldProps {
  label: string;
  helperText?: React.ReactNode;
  /** Fehlermeldung; färbt das Feld rot. */
  error?: string;
  /** Das Eingabefeld selbst (Input, Textarea …). */
  children: React.ReactNode;
}

/** Eingabefeld mit Label darüber und Hilfetext darunter. */
export function SettingsField({
  label,
  helperText,
  error,
  children,
}: SettingsFieldProps) {
  const { layout } = useSettingsNavigation();
  const mobile = layout === "mobile";

  // Field.Root verbindet Label, Eingabe und Hilfetext automatisch per id/aria.
  return (
    <Field.Root
      invalid={error !== undefined}
      px={mobile ? "4" : "0"}
      py={mobile ? "3" : "0"}
      gap="1.5"
    >
      <Field.Label
        fontSize="sm"
        fontWeight={mobile ? "normal" : "semibold"}
        color={mobile ? "fg.muted" : undefined}
      >
        {label}
      </Field.Label>
      {children}
      <Field.ErrorText>{error}</Field.ErrorText>
      {helperText && <Field.HelperText>{helperText}</Field.HelperText>}
    </Field.Root>
  );
}

interface SettingsSegmentedProps {
  value: string;
  onChange: React.Dispatch<string>;
  items: { value: string; label: string }[];
  /** Ergibt data-testid = Präfix + value, z. B. "themeSelectlight". */
  testIdPrefix?: string;
  label: string;
}

/** Segment-Schalter für 2–4 Optionen (statt Radio-Buttons). */
export function SettingsSegmented({
  value,
  onChange,
  items,
  testIdPrefix,
  label,
}: SettingsSegmentedProps) {
  const { layout } = useSettingsNavigation();

  return (
    <SegmentGroup.Root
      value={value}
      onValueChange={(details) => {
        if (details.value) onChange(details.value);
      }}
      size="sm"
      aria-label={label}
      w={layout === "mobile" ? "full" : undefined}
    >
      <SegmentGroup.Indicator bg="bg.panel" />
      {items.map((item) => (
        <SegmentGroup.Item
          key={item.value}
          value={item.value}
          flex={layout === "mobile" ? "1" : undefined}
          justifyContent="center"
          data-testid={testIdPrefix ? testIdPrefix + item.value : undefined}
        >
          <SegmentGroup.ItemText>{item.label}</SegmentGroup.ItemText>
          <SegmentGroup.ItemHiddenInput />
        </SegmentGroup.Item>
      ))}
    </SegmentGroup.Root>
  );
}

interface SettingsLinkRowProps {
  label: React.ReactNode;
  description?: React.ReactNode;
  /** Kurzer Wert vor dem Pfeil, z. B. eine Anzahl. */
  value?: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  "data-testid"?: string;
}

/** Mobil: Zeile mit Pfeil, die eine Unterseite oder einen Dialog öffnet. */
export function SettingsLinkRow({
  label,
  description,
  value,
  onClick,
  disabled,
  "data-testid": testId,
}: SettingsLinkRowProps) {
  return (
    <Button
      variant="ghost"
      w="full"
      h="auto"
      minH="52px"
      px="4"
      py="2.5"
      gap="3"
      borderRadius="0"
      justifyContent="flex-start"
      fontWeight="normal"
      textAlign="start"
      whiteSpace="normal"
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
    >
      <Box flex="1" minW="0">
        <Text fontSize="md">{label}</Text>
        {description && (
          <Text fontSize="sm" color="fg.muted" mt="0.5">
            {description}
          </Text>
        )}
      </Box>
      {value != null && (
        <Text fontSize="md" color="fg.muted">
          {value}
        </Text>
      )}
      <Box color="fg.subtle" flexShrink={0}>
        <LuChevronRight aria-hidden />
      </Box>
    </Button>
  );
}

interface SettingsActionRowProps extends ButtonProps {
  /** Blau für Aktionen, Rot für Löschen und Zurücksetzen. */
  tone?: "blue" | "red";
}

/**
 * Mobil: ganze Zeile als Knopf in einer Gruppe, z. B. „Exportieren“ oder „GPT löschen …“.
 * Mit forwardRef, damit sie auch als Auslöser (asChild) etwa für einen Datei-Dialog dient.
 */
export const SettingsActionRow = React.forwardRef<
  HTMLButtonElement,
  SettingsActionRowProps
>(function SettingsActionRow({ tone = "blue", ...props }, ref) {
  return (
    <Button
      ref={ref}
      variant="ghost"
      w="full"
      minH="52px"
      px="4"
      justifyContent="flex-start"
      borderRadius="0"
      fontWeight="normal"
      fontSize="md"
      color={tone === "red" ? "fg.error" : "blue.fg"}
      {...props}
    />
  );
});

/**
 * Eingabefeld für Einstellungen.
 * Mobil ohne eigenen Rahmen und ohne Unterlinie: Die Trennlinie der Gruppe reicht,
 * sonst stünden zwei Striche untereinander. Desktop: normales Feld mit Rahmen.
 */
export const SettingsInput = React.forwardRef<HTMLInputElement, InputProps>(
  function SettingsInput(props, ref) {
    const { layout } = useSettingsNavigation();
    const mobileStyle =
      layout === "mobile"
        ? {
            variant: "flushed" as const,
            borderBottomWidth: "0",
            _focusVisible: { boxShadow: "none" },
          }
        : { variant: "outline" as const };
    return <Input ref={ref} {...mobileStyle} {...props} />;
  },
);
