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
import { useGlobal } from "../context";
import { defaultOpenAIBaseUrl } from "../context/initState";
import { useCustomGpts } from "../hooks";
import { getChatAttachmentReferences } from "../utils/chatAttachments";
import { languageOptions } from "../utils/options";
import { privacyStateOf } from "./privacy/privacyState";
import { useZkVaultContext } from "./privacy/ZkVaultContext";
import {
  currentPage,
  SettingsPage,
  type SettingsSection,
} from "./settingsNavigation";
import { settingsSummaries } from "./settingsSummaries";
import {
  getSettingsSectionMeta,
  settingsSectionGroups,
} from "./settingsSectionMeta";
import { useSettingsNavigation } from "./SettingsNavigationContext";
import { SettingsSectionContent } from "./SettingsSectionContent";
import { SettingsCloseButton } from "./SettingsCloseButton";
import { PasskeyList } from "./privacy/PasskeyList";
import { MobileGptEditor } from "./gpts/MobileGptEditor";
import { GptName } from "./gpts/GptName";
import { SkillEditor } from "./skills/SkillEditor";
import { SkillName } from "./skills/SkillName";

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

/** Werte rechts in der Startliste, z. B. „Hell · Deutsch“ oder „Entsperrt“. */
function useMobileSummaries() {
  const { t } = useTranslation();
  const { options, chat, currentChat } = useGlobal();
  const vault = useZkVaultContext();
  const { customGpts } = useCustomGpts();

  const summaries = settingsSummaries({
    theme: options.general.theme,
    languageLabel: languageOptions.find(
      (option) => option.value === options.general.language,
    )?.label,
    baseUrl: options.openai.baseUrl,
    defaultBaseUrl: defaultOpenAIBaseUrl,
    privacyStatus: privacyStateOf(vault).status,
    gptCount: customGpts.length,
    attachmentCount: getChatAttachmentReferences(chat.at(currentChat)).length,
  });

  return (section: SettingsSection) =>
    (summaries.get(section) ?? [])
      .map((part) => ("text" in part ? part.text : t(part.key, part.values)))
      .join(" · ");
}

function MobileHome() {
  const { t } = useTranslation();
  const { openSection } = useSettingsNavigation();
  const summaryOf = useMobileSummaries();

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
                const {
                  icon: Icon,
                  labelKey,
                  tileColor,
                } = getSettingsSectionMeta(id);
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
                    onClick={() => {
                      openSection(id);
                    }}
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
                    <Text
                      color="fg.muted"
                      truncate
                      maxW="45%"
                      data-testid={`settings-summary-${id}`}
                    >
                      {summaryOf(id)}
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
      {/* Seiten mindestens so breit wie ihre Knöpfe; ein langer Titel wird gekürzt. */}
      <Grid
        templateColumns="minmax(max-content, 1fr) minmax(0, auto) minmax(max-content, 1fr)"
        columnGap="2"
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
      const meta = getSettingsSectionMeta(page.section);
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
        content: <MobileGptEditor gptId={page.gptId} />,
      };
    case "skill":
      return {
        title: <SkillName skillId={page.skillId} />,
        content: <SkillEditor skillId={page.skillId} />,
      };
    default:
      return null;
  }
}
