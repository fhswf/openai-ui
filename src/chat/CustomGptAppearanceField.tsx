import React from "react";
import { Box, HStack, IconButton, Stack, Text } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { LuCheck } from "react-icons/lu";
import {
  CUSTOM_GPT_COLORS,
  CUSTOM_GPT_ICON_KEYS,
  resolveCustomGptAppearance,
} from "./utils/customGptAppearance";
import type {
  CustomGptColor,
  CustomGptIconKey,
} from "./utils/customGptAppearance";
import { getCustomGptIconComponent } from "./CustomGptIcon";
import type { CustomGptFieldProps } from "./customGptEditorTypes";

interface PickerProps<Key> {
  selected: Key;
  color: CustomGptColor;
  onSelect: (key: Key) => void;
}

function CustomGptIconPicker({
  selected,
  color,
  onSelect,
}: PickerProps<CustomGptIconKey>) {
  const { t } = useTranslation();
  return (
    <HStack
      gap="1.5"
      flexWrap="wrap"
      role="group"
      aria-label={t("custom_gpt_icon")}
    >
      {CUSTOM_GPT_ICON_KEYS.map((key) => {
        const Icon = getCustomGptIconComponent(key);
        const isSelected = key === selected;
        return (
          <IconButton
            key={key}
            size="sm"
            variant={isSelected ? "subtle" : "ghost"}
            colorPalette={isSelected ? color : undefined}
            aria-pressed={isSelected}
            aria-label={t(`custom_gpt_icon_${key}`)}
            title={t(`custom_gpt_icon_${key}`)}
            onClick={() => {
              onSelect(key);
            }}
          >
            <Icon />
          </IconButton>
        );
      })}
    </HStack>
  );
}

function CustomGptColorPicker({
  selected,
  onSelect,
}: Omit<PickerProps<CustomGptColor>, "color">) {
  const { t } = useTranslation();
  return (
    <HStack
      gap="1.5"
      flexWrap="wrap"
      role="group"
      aria-label={t("custom_gpt_color")}
    >
      {CUSTOM_GPT_COLORS.map((key) => {
        const isSelected = key === selected;
        return (
          <IconButton
            key={key}
            size="sm"
            variant="ghost"
            aria-pressed={isSelected}
            aria-label={t(`custom_gpt_color_${key}`)}
            title={t(`custom_gpt_color_${key}`)}
            onClick={() => {
              onSelect(key);
            }}
          >
            <Box
              as="span"
              display="inline-flex"
              alignItems="center"
              justifyContent="center"
              boxSize="5"
              borderRadius="full"
              bg={`${key}.solid`}
              color={`${key}.contrast`}
              outline={isSelected ? "2px solid" : undefined}
              outlineColor={isSelected ? `${key}.solid` : undefined}
              outlineOffset="2px"
            >
              {isSelected && <LuCheck size={12} />}
            </Box>
          </IconButton>
        );
      })}
    </HStack>
  );
}

export function CustomGptAppearanceField({
  customGpt,
  updateCustomGpt,
}: CustomGptFieldProps) {
  const { t } = useTranslation();
  const { icon, color } = resolveCustomGptAppearance(customGpt);
  return (
    <Stack gap="3">
      <Stack gap="1.5">
        <Text fontSize="sm" fontWeight="medium">
          {t("custom_gpt_icon")}
        </Text>
        <CustomGptIconPicker
          selected={icon}
          color={color}
          onSelect={(key) => {
            updateCustomGpt(customGpt.id, { icon: key });
          }}
        />
      </Stack>
      <Stack gap="1.5">
        <Text fontSize="sm" fontWeight="medium">
          {t("custom_gpt_color")}
        </Text>
        <CustomGptColorPicker
          selected={color}
          onSelect={(key) => {
            updateCustomGpt(customGpt.id, { color: key });
          }}
        />
      </Stack>
    </Stack>
  );
}
