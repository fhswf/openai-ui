import React from "react";
import {
  Box,
  Button,
  Dialog,
  Flex,
  Heading,
  HStack,
  Separator,
  Stack,
  Text,
} from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { activeGptId, activeSection, activeSkillId } from "./settingsNavigation";
import {
  getSettingsSectionMeta,
  settingsSectionGroups,
} from "./settingsSectionMeta";
import { useSettingsNavigation } from "./SettingsNavigationContext";
import { SettingsSectionContent } from "./SettingsSectionContent";
import { SettingsCloseButton } from "./SettingsCloseButton";

/** Desktop: Kopfzeile, links die Bereiche, rechts der Inhalt. */
export function SettingsDesktopLayout() {
  const { t } = useTranslation();
  const { stack, openSection } = useSettingsNavigation();
  // Ohne gewählten Bereich (z. B. frisch geöffnet) startet der Desktop bei "Allgemein".
  const section = activeSection(stack) ?? "general";
  const meta = getSettingsSectionMeta(section);
  // Die Bearbeiten-Ansicht eines GPTs oder Skills bringt eigene Überschrift und Zurück-Knopf mit.
  const showHeading = !activeGptId(stack) && !activeSkillId(stack);

  return (
    <Flex direction="column" h="full">
      <HStack
        justify="space-between"
        px="6"
        py="4"
        borderBottomWidth="1px"
        flexShrink={0}
      >
        <HStack align="baseline" gap="4">
          <Dialog.Title fontSize="xl" data-testid="SettingsHeader">
            {t("settings_title")}
          </Dialog.Title>
          <Text fontSize="sm" color="fg.muted">
            {t("settings_autosave")}
          </Text>
        </HStack>
        <SettingsCloseButton />
      </HStack>

      <Flex flex="1" minH="0">
        <Stack
          as="nav"
          aria-label={t("settings_nav_label")}
          w="248px"
          flexShrink={0}
          gap="0.5"
          px="3"
          py="4"
          borderEndWidth="1px"
          bg="bg"
          overflowY="auto"
        >
          {settingsSectionGroups.map((group, groupIndex) => (
            <React.Fragment key={group.join("-")}>
              {groupIndex > 0 && <Separator my="2.5" mx="2" />}
              {group.map((id) => {
                const { icon: Icon, labelKey } = getSettingsSectionMeta(id);
                const selected = id === section;
                return (
                  <Button
                    key={id}
                    variant={selected ? "subtle" : "ghost"}
                    colorPalette={selected ? "blue" : "gray"}
                    justifyContent="flex-start"
                    fontWeight={selected ? "semibold" : "medium"}
                    aria-current={selected ? "page" : undefined}
                    onClick={() => {
                      openSection(id);
                    }}
                    data-testid={`settings-nav-${id}`}
                  >
                    <Icon aria-hidden />
                    {t(labelKey)}
                  </Button>
                );
              })}
            </React.Fragment>
          ))}
        </Stack>

        {/* Kein <main>: die Seite hat schon eins (Chat), und style.less färbt jedes main grau. */}
        <Box flex="1" minW="0" overflowY="auto" px="12" py="8">
          <Box maxW="720px">
            {showHeading && (
              <>
                <Heading as="h2" size="lg">
                  {t(meta.labelKey)}
                </Heading>
                <Text mt="1" mb="6" color="fg.muted">
                  {t(meta.descriptionKey)}
                </Text>
              </>
            )}
            <SettingsSectionContent section={section} />
          </Box>
        </Box>
      </Flex>
    </Flex>
  );
}
