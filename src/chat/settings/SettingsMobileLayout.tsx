import React from "react";
import {
  Box,
  Button,
  Dialog,
  Flex,
  Grid,
  HStack,
  Stack,
  Text,
} from "@chakra-ui/react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { currentPage, SettingsPage } from "./settingsNavigation";
import {
  settingsSectionGroups,
  settingsSectionMeta,
} from "./settingsSectionMeta";
import { useSettingsNavigation } from "./SettingsNavigationContext";
import { SettingsSectionContent } from "./SettingsSectionContent";
import { SettingsCloseButton } from "./SettingsCloseButton";
import { PasskeyList } from "./privacy/PasskeyList";
import { GptEditor } from "./gpts/GptEditor";
import { GptName } from "./gpts/GptName";

/** Mobil: Startliste und darüber gestapelte Detailseiten mit Zurück-Leiste. */
export function SettingsMobileLayout() {
  const { stack } = useSettingsNavigation();
  const page = currentPage(stack);

  return (
    // Hell: graue Fläche mit weißen Gruppen. Dunkel ist bg.muted gleich bg.panel,
    // darum dort die dunklere Grundfarbe, damit die Gruppen sichtbar bleiben.
    <Flex direction="column" h="full" bg={{ _light: "bg.muted", _dark: "bg" }}>
      {page.kind === "home" ? <MobileHome /> : <MobileDetail page={page} />}
    </Flex>
  );
}

function MobileHome() {
  const { t } = useTranslation();
  const { openSection } = useSettingsNavigation();

  return (
    <>
      <Flex justify="flex-end" px="2" pt="2" flexShrink={0}>
        <SettingsCloseButton />
      </Flex>
      <Box flex="1" overflowY="auto" px="4" pb="6">
        <Dialog.Title
          as="h1"
          fontSize="3xl"
          fontWeight="bold"
          mx="1"
          mb="4"
          data-testid="SettingsHeader"
        >
          {t("settings_title")}
        </Dialog.Title>

        <Stack as="nav" aria-label={t("settings_nav_label")} gap="5">
          {settingsSectionGroups.map((group) => (
            <Box
              key={group.join("-")}
              bg="bg.panel"
              borderRadius="xl"
              overflow="hidden"
            >
              {group.map((id, index) => {
                const { icon: Icon, labelKey, tileColor } =
                  settingsSectionMeta[id];
                return (
                  <Button
                    key={id}
                    variant="ghost"
                    w="full"
                    h="auto"
                    minH="52px"
                    px="3.5"
                    gap="3"
                    justifyContent="flex-start"
                    borderRadius="0"
                    borderBottomWidth={index < group.length - 1 ? "1px" : 0}
                    fontWeight="normal"
                    fontSize="md"
                    onClick={() => openSection(id)}
                    data-testid={`settings-nav-${id}`}
                  >
                    <Flex
                      boxSize="30px"
                      borderRadius="md"
                      bg={tileColor}
                      color="white"
                      align="center"
                      justify="center"
                      flexShrink={0}
                    >
                      <Icon aria-hidden />
                    </Flex>
                    <Text flex="1" textAlign="start">
                      {t(labelKey)}
                    </Text>
                    <LuChevronRight aria-hidden />
                  </Button>
                );
              })}
            </Box>
          ))}
        </Stack>

        <Text textAlign="center" fontSize="sm" color="fg.muted" mt="4">
          {t("settings_autosave")}
        </Text>
      </Box>
    </>
  );
}

function MobileDetail({ page }: { page: Exclude<SettingsPage, { kind: "home" }> }) {
  const { t } = useTranslation();
  const { pop } = useSettingsNavigation();
  const detail = describeMobilePage(page, t);
  if (!detail) return null;

  return (
    <>
      <Grid
        templateColumns="1fr auto 1fr"
        alignItems="center"
        px="1"
        py="2"
        borderBottomWidth="1px"
        flexShrink={0}
      >
        <Button
          variant="plain"
          colorPalette="blue"
          color="colorPalette.fg"
          justifySelf="start"
          px="2"
          onClick={pop}
        >
          <LuChevronLeft aria-hidden />
          {t("settings_back")}
        </Button>
        <Dialog.Title
          fontSize="md"
          fontWeight="semibold"
          truncate
          data-testid="SettingsHeader"
        >
          {detail.title}
        </Dialog.Title>
        <HStack justifySelf="end">
          <SettingsCloseButton />
        </HStack>
      </Grid>
      <Box flex="1" overflowY="auto" px="4" py="5">
        {detail.description && (
          <Text fontSize="sm" color="fg.muted" mx="1" mb="4">
            {detail.description}
          </Text>
        )}
        {detail.content}
      </Box>
    </>
  );
}

interface MobilePageDetail {
  title: React.ReactNode;
  description?: string;
  content: React.ReactNode;
}

/** Titel, Beschreibung und Inhalt einer Detailseite. */
function describeMobilePage(
  page: Exclude<SettingsPage, { kind: "home" }>,
  t: TFunction,
): MobilePageDetail | null {
  switch (page.kind) {
    case "section": {
      const meta = settingsSectionMeta[page.section];
      return {
        title: t(meta.labelKey),
        description: t(meta.descriptionKey),
        content: <SettingsSectionContent section={page.section} />,
      };
    }
    case "passkeys":
      return {
        title: t("settings_privacy_passkeys"),
        description: t("settings_privacy_passkeys_desc"),
        content: <PasskeyList />,
      };
    case "gpt":
      return {
        title: <GptName gptId={page.gptId} />,
        content: <GptEditor gptId={page.gptId} />,
      };
    default:
      // Unterseiten einzelner GPT-Felder kommen in Schritt 9 dazu.
      return null;
  }
}
