import React from "react";
import {
  Box,
  Flex,
  SegmentGroup,
  Stack,
  StackSeparator,
  Text,
} from "@chakra-ui/react";
import { useSettingsNavigation } from "./SettingsNavigationContext";

interface SettingsGroupProps {
  /** Kleine Überschrift in Großbuchstaben über der Gruppe. */
  title?: string;
  /** Erklärung unter der Gruppe. */
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Zeilen mit Trennlinien.
 * Desktop: offene Liste. Mobil: weiße, abgerundete Kachel wie in iOS-Einstellungen.
 */
export function SettingsGroup({ title, footer, children }: SettingsGroupProps) {
  const { layout } = useSettingsNavigation();
  const mobile = layout === "mobile";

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
        gap="0"
        separator={<StackSeparator borderColor="border.muted" />}
        {...(mobile && {
          bg: "bg.panel",
          borderRadius: "xl",
          overflow: "hidden",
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

interface SettingsSegmentedProps {
  value: string;
  onChange: (value: string) => void;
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
