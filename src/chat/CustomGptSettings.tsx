import React, { useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  Card,
  Field,
  Heading,
  HStack,
  IconButton,
  Input,
  NativeSelect,
  Stack,
  Text,
  Textarea,
} from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { MdAdd, MdDeleteOutline } from "react-icons/md";
import {
  LuArrowDown,
  LuArrowUp,
  LuCheck,
  LuCopy,
  LuDownload,
  LuShare2,
  LuStar,
  LuUpload,
} from "react-icons/lu";
import { v7 as uuidv7 } from "uuid";
import { toaster } from "../components/ui/toaster";
import {
  CustomGptImportError,
  customGptExportFileName,
  parseCustomGptImport,
  serializeCustomGpt,
} from "./utils/customGptTransfer";
import { downloadJsonFile } from "./utils/settings";
import { CustomGptShareDialog } from "./CustomGptShareDialog";
import { Switch } from "../components/ui/switch";
import { Checkbox } from "../components/ui/checkbox";
import { useGlobal } from "./context";
import { useCustomGpts } from "./hooks";
import type { CustomGpt } from "./context/types";
import {
  getModelOptions,
  reasoningEfforts,
  supportsReasoningEffort,
} from "./utils/options";
import {
  FILE_SEARCH_TOOL_PREFIX,
  listFileSearchStores,
  registerVectorStore,
  syncFileSearchRegistry,
} from "./utils/fileSearch";
import { useFileSearchRegistry } from "./hooks/useFileSearchRegistry";
import {
  isVectorStoreAccessDenied,
  listVectorStores,
} from "./service/vectorStores";
import { CUSTOM_GPT_NAME_MAX_LENGTH } from "./utils/customGpts";
import {
  CUSTOM_GPT_COLORS,
  CUSTOM_GPT_ICON_KEYS,
  resolveCustomGptAppearance,
} from "./utils/customGptAppearance";
import { CustomGptIcon, getCustomGptIconComponent } from "./CustomGptIcon";
import { nonEmpty } from "./utils/text";

/** The actions come straight from the hook, so their types stay in sync. */
type CustomGptActions = ReturnType<typeof useCustomGpts>;

interface CustomGptCardProps {
  customGpt: CustomGpt;
  updateCustomGpt: CustomGptActions["updateCustomGpt"];
  removeCustomGpt: CustomGptActions["removeCustomGpt"];
  duplicateCustomGpt: CustomGptActions["duplicateCustomGpt"];
  moveCustomGpt: CustomGptActions["moveCustomGpt"];
  isFirst: boolean;
  isLast: boolean;
  isDefault: boolean;
  setDefaultCustomGpt: CustomGptActions["setDefaultCustomGpt"];
}

type CustomGptFieldProps = Pick<
  CustomGptCardProps,
  "customGpt" | "updateCustomGpt"
>;

const isRegularTool = (key: string) => !key.startsWith(FILE_SEARCH_TOOL_PREFIX);

function CustomGptNameField({
  customGpt,
  updateCustomGpt,
}: CustomGptFieldProps) {
  const { t } = useTranslation();
  return (
    <Field.Root>
      <Field.Label>{t("custom_gpt_name")}</Field.Label>
      <Input
        maxLength={CUSTOM_GPT_NAME_MAX_LENGTH}
        value={customGpt.name}
        onChange={(event) =>
          updateCustomGpt(customGpt.id, { name: event.target.value })
        }
      />
    </Field.Root>
  );
}

function CustomGptAppearanceField({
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
        <HStack
          gap="1.5"
          flexWrap="wrap"
          role="group"
          aria-label={t("custom_gpt_icon")}
        >
          {CUSTOM_GPT_ICON_KEYS.map((key) => {
            const Icon = getCustomGptIconComponent(key);
            const selected = key === icon;
            return (
              <IconButton
                key={key}
                size="sm"
                variant={selected ? "subtle" : "ghost"}
                colorPalette={selected ? color : undefined}
                aria-pressed={selected}
                aria-label={t(`custom_gpt_icon_${key}`)}
                title={t(`custom_gpt_icon_${key}`)}
                onClick={() => {
                  updateCustomGpt(customGpt.id, { icon: key });
                }}
              >
                <Icon />
              </IconButton>
            );
          })}
        </HStack>
      </Stack>
      <Stack gap="1.5">
        <Text fontSize="sm" fontWeight="medium">
          {t("custom_gpt_color")}
        </Text>
        <HStack
          gap="1.5"
          flexWrap="wrap"
          role="group"
          aria-label={t("custom_gpt_color")}
        >
          {CUSTOM_GPT_COLORS.map((key) => {
            const selected = key === color;
            return (
              <IconButton
                key={key}
                size="sm"
                variant="ghost"
                aria-pressed={selected}
                aria-label={t(`custom_gpt_color_${key}`)}
                title={t(`custom_gpt_color_${key}`)}
                onClick={() => {
                  updateCustomGpt(customGpt.id, { color: key });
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
                  outline={selected ? "2px solid" : undefined}
                  outlineColor={selected ? `${key}.solid` : undefined}
                  outlineOffset="2px"
                >
                  {selected && <LuCheck size={12} />}
                </Box>
              </IconButton>
            );
          })}
        </HStack>
      </Stack>
    </Stack>
  );
}

function CustomGptPromptField({
  customGpt,
  updateCustomGpt,
}: CustomGptFieldProps) {
  const { t } = useTranslation();
  return (
    <Field.Root>
      <Field.Label>{t("custom_gpt_system_prompt")}</Field.Label>
      <Textarea
        minH="10rem"
        resize="vertical"
        value={customGpt.systemPrompt}
        onChange={(event) =>
          updateCustomGpt(customGpt.id, {
            systemPrompt: event.target.value,
          })
        }
      />
      <Field.HelperText>{t("custom_gpt_system_prompt_help")}</Field.HelperText>
    </Field.Root>
  );
}

function CustomGptModelField({
  customGpt,
  updateCustomGpt,
}: CustomGptFieldProps) {
  const { t } = useTranslation();
  const { options } = useGlobal();
  const modelOptions = getModelOptions(options.openai);
  const unavailableModel =
    customGpt.model &&
    !modelOptions.some((option) => option.value === customGpt.model)
      ? customGpt.model
      : undefined;
  return (
    <Field.Root>
      <Field.Label>{t("custom_gpt_model")}</Field.Label>
      <NativeSelect.Root>
        <NativeSelect.Field
          value={customGpt.model ?? ""}
          onChange={(event) =>
            updateCustomGpt(customGpt.id, {
              model: event.target.value || undefined,
            })
          }
        >
          <option value="">
            {t("custom_gpt_use_global", { value: options.openai.model })}
          </option>
          {modelOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
          {unavailableModel && (
            <option value={unavailableModel}>
              {unavailableModel} ({t("custom_gpt_not_available")})
            </option>
          )}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
      <Field.HelperText>
        {unavailableModel
          ? t("custom_gpt_warning_model_unavailable", {
              model: unavailableModel,
            })
          : t("custom_gpt_model_help")}
      </Field.HelperText>
    </Field.Root>
  );
}

function CustomGptReasoningField({
  customGpt,
  updateCustomGpt,
}: CustomGptFieldProps) {
  const { t } = useTranslation();
  const { options } = useGlobal();
  const model = nonEmpty(customGpt.model) ?? options.openai.model;
  if (!supportsReasoningEffort(model)) {
    return null;
  }
  return (
    <Field.Root>
      <Field.Label>{t("custom_gpt_reasoning_effort")}</Field.Label>
      <NativeSelect.Root>
        <NativeSelect.Field
          value={customGpt.reasoningEffort ?? ""}
          onChange={(event) => {
            // "" (use the global setting) matches no effort and becomes undefined.
            updateCustomGpt(customGpt.id, {
              reasoningEffort: reasoningEfforts.find(
                (effort) => effort === event.target.value,
              ),
            });
          }}
        >
          <option value="">
            {t("custom_gpt_use_global", {
              value: t("reasoning_effort_" + options.openai.reasoningEffort),
            })}
          </option>
          {reasoningEfforts.map((effort) => (
            <option key={effort} value={effort}>
              {t("reasoning_effort_" + effort)}
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
    </Field.Root>
  );
}

function CustomGptToolsField({
  customGpt,
  updateCustomGpt,
}: CustomGptFieldProps) {
  const { t } = useTranslation();
  const { options } = useGlobal();
  const availableTools =
    options.openai.tools instanceof Map
      ? [...options.openai.tools.keys()].filter(isRegularTool)
      : [];
  const gptTools = customGpt.tools;
  // Tools the GPT still lists although they were deleted; shown so they can
  // be unchecked.
  const missingTools = (gptTools ?? []).filter(
    (key) => isRegularTool(key) && !availableTools.includes(key),
  );

  const setOwnTools = (enabled: boolean) => {
    updateCustomGpt(customGpt.id, {
      tools: enabled
        ? [...options.openai.toolsEnabled].filter(isRegularTool)
        : undefined,
    });
  };

  const toggleTool = (key: string, checked: boolean) => {
    const current = gptTools ?? [];
    updateCustomGpt(customGpt.id, {
      tools: checked
        ? [...current, key]
        : current.filter((tool) => tool !== key),
    });
  };

  return (
    <Stack gap="2">
      <Field.Root>
        <Switch
          checked={gptTools !== undefined}
          onCheckedChange={(event) => {
            setOwnTools(event.checked);
          }}
        >
          {t("custom_gpt_own_tools")}
        </Switch>
        <Field.HelperText>{t("custom_gpt_own_tools_help")}</Field.HelperText>
      </Field.Root>
      {gptTools && (
        <Stack
          gap="2"
          paddingInlineStart="2"
          role="group"
          aria-label={t("custom_gpt_own_tools")}
        >
          {availableTools.map((key) => (
            <Checkbox
              key={key}
              checked={gptTools.includes(key)}
              onCheckedChange={(event) => {
                toggleTool(key, event.checked === true);
              }}
            >
              {key}
            </Checkbox>
          ))}
          {missingTools.map((key) => (
            <Checkbox
              key={key}
              checked
              onCheckedChange={(event) => {
                toggleTool(key, event.checked === true);
              }}
              data-testid="CustomGptMissingTool"
            >
              <Text as="span" color="fg.muted" textDecoration="line-through">
                {key}
              </Text>{" "}
              <Text as="span" color="fg.muted" fontSize="xs">
                ({t("custom_gpt_not_available")})
              </Text>
            </Checkbox>
          ))}
        </Stack>
      )}
    </Stack>
  );
}

interface StoreEntry {
  id: string;
  name: string;
}

/** Loads the collections from the server and keeps the registry in sync. */
function useKnowledgeStores(enabled: boolean, gptStoreIds: string[]) {
  const { options } = useGlobal();
  const { registry, updateRegistry } = useFileSearchRegistry();
  const [serverStores, setServerStores] = useState<StoreEntry[] | null>(null);
  const [loadError, setLoadError] = useState<"access_denied" | "failed" | null>(
    null,
  );
  const { apiKey, vectorStoreBaseUrl } = options.openai;

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    listVectorStores(options)
      .then((loaded) => {
        if (cancelled) return;
        const stores = loaded.map(({ id, name }) => ({ id, name: name || id }));
        setServerStores(stores);
        setLoadError(null);
        updateRegistry((current) =>
          syncFileSearchRegistry(current, stores, gptStoreIds),
        );
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        // Fall back to the collections known from the tool registry.
        console.error("Could not load vector stores: %o", error);
        setServerStores(null);
        setLoadError(
          isVectorStoreAccessDenied(error) ? "access_denied" : "failed",
        );
      });
    return () => {
      cancelled = true;
    };
    // Reload when the section opens or the account changes (e.g. AI-Hub on or
    // off), but not on every other options change.
  }, [enabled, apiKey, vectorStoreBaseUrl]);

  return {
    stores: serverStores ?? listFileSearchStores(registry.tools),
    loadError,
  };
}

function CustomGptKnowledgeField({
  customGpt,
  updateCustomGpt,
}: CustomGptFieldProps) {
  const { t } = useTranslation();
  const { updateRegistry, isInChat } = useFileSearchRegistry();
  const gptStoreIds = customGpt.knowledgeStoreIds;
  const { stores, loadError } = useKnowledgeStores(
    gptStoreIds !== undefined,
    gptStoreIds ?? [],
  );
  // Without access the selection is kept but cannot be changed.
  const accessDenied = loadError === "access_denied";
  const unreachableLabel = (
    <Text as="span" color="fg.muted" fontSize="xs">
      ({t("vector_store_unreachable")})
    </Text>
  );
  // Collections the GPT still lists although they were deleted.
  const missingStoreIds = (gptStoreIds ?? []).filter(
    (id) => !stores.some((store) => store.id === id),
  );

  const setOwnKnowledge = (enabled: boolean) => {
    updateCustomGpt(customGpt.id, {
      // Start with the collections that are active in the chat right now.
      knowledgeStoreIds: enabled
        ? stores.filter((store) => isInChat(store.id)).map((store) => store.id)
        : undefined,
      // "Answer only from the knowledge" belongs to the GPT's own collections.
      ...(enabled ? {} : { knowledgeOnly: undefined }),
    });
  };

  const toggleStore = (store: StoreEntry, checked: boolean) => {
    const otherIds = (gptStoreIds ?? []).filter((id) => id !== store.id);
    if (checked) {
      updateRegistry((current) => registerVectorStore(current, store));
    }
    updateCustomGpt(customGpt.id, {
      knowledgeStoreIds: checked ? [...otherIds, store.id] : otherIds,
    });
  };

  return (
    <Stack gap="2">
      <Field.Root>
        <Switch
          checked={gptStoreIds !== undefined}
          onCheckedChange={(event) => {
            setOwnKnowledge(event.checked);
          }}
          data-testid="CustomGptOwnKnowledgeSwitch"
        >
          {t("custom_gpt_own_knowledge")}
        </Switch>
        <Field.HelperText>
          {t("custom_gpt_own_knowledge_help")}
        </Field.HelperText>
      </Field.Root>
      {gptStoreIds && (
        <Stack
          gap="2"
          paddingInlineStart="2"
          role="group"
          aria-label={t("custom_gpt_own_knowledge")}
        >
          {loadError && (
            <Text
              fontSize="sm"
              color="orange.fg"
              data-testid="CustomGptKnowledgeLoadFailed"
            >
              {t(
                accessDenied
                  ? "custom_gpt_knowledge_access_denied"
                  : "custom_gpt_knowledge_load_failed",
              )}
            </Text>
          )}
          {!loadError &&
            stores.length === 0 &&
            missingStoreIds.length === 0 && (
              <Text fontSize="sm" color="fg.muted">
                {t("custom_gpt_no_knowledge_stores")}
              </Text>
            )}
          {stores.map((store) => (
            <Checkbox
              key={store.id}
              checked={gptStoreIds.includes(store.id)}
              disabled={accessDenied}
              onCheckedChange={(event) => {
                toggleStore(store, event.checked === true);
              }}
              data-testid={`CustomGptKnowledgeStore-${store.id}`}
            >
              {store.name} {accessDenied && unreachableLabel}
            </Checkbox>
          ))}
          {accessDenied &&
            missingStoreIds.map((id) => (
              <Checkbox key={id} checked disabled>
                {t("custom_gpt_knowledge_store")} {unreachableLabel}
              </Checkbox>
            ))}
          {!accessDenied &&
            missingStoreIds.map((id) => (
              <Checkbox
                key={id}
                checked
                onCheckedChange={() =>
                  updateCustomGpt(customGpt.id, {
                    knowledgeStoreIds: gptStoreIds.filter(
                      (storeId) => storeId !== id,
                    ),
                  })
                }
                data-testid="CustomGptMissingKnowledgeStore"
              >
                <Text as="span" color="fg.muted" textDecoration="line-through">
                  {t("custom_gpt_knowledge_store")}
                </Text>{" "}
                <Text as="span" color="fg.muted" fontSize="xs">
                  ({t("custom_gpt_not_available")})
                </Text>
              </Checkbox>
            ))}
        </Stack>
      )}
      {gptStoreIds && gptStoreIds.length > 0 && (
        <Field.Root paddingBlockStart="2">
          <Switch
            checked={customGpt.knowledgeOnly ?? false}
            onCheckedChange={(event) =>
              updateCustomGpt(customGpt.id, {
                knowledgeOnly: event.checked || undefined,
              })
            }
            data-testid="CustomGptKnowledgeOnlySwitch"
          >
            {t("custom_gpt_knowledge_only")}
          </Switch>
          <Field.HelperText>
            {t("custom_gpt_knowledge_only_help")}
          </Field.HelperText>
        </Field.Root>
      )}
    </Stack>
  );
}

function CustomGptSharePurposeField({
  customGpt,
  updateCustomGpt,
}: CustomGptFieldProps) {
  const { t } = useTranslation();
  return (
    <Field.Root>
      <Field.Label>{t("custom_gpt_share_purpose")}</Field.Label>
      <Textarea
        resize="vertical"
        value={customGpt.sharePurpose ?? ""}
        onChange={(event) =>
          updateCustomGpt(customGpt.id, { sharePurpose: event.target.value })
        }
      />
      <Field.HelperText>{t("custom_gpt_share_purpose_help")}</Field.HelperText>
    </Field.Root>
  );
}

function CustomGptShareTitleField({
  customGpt,
  updateCustomGpt,
}: CustomGptFieldProps) {
  const { t } = useTranslation();
  return (
    <Field.Root>
      <Field.Label>{t("custom_gpt_share_title")}</Field.Label>
      <Input
        value={customGpt.shareTitle ?? ""}
        onChange={(event) =>
          updateCustomGpt(customGpt.id, { shareTitle: event.target.value })
        }
      />
      <Field.HelperText>{t("custom_gpt_share_title_help")}</Field.HelperText>
    </Field.Root>
  );
}

function CustomGptBotStartsField({
  customGpt,
  updateCustomGpt,
}: CustomGptFieldProps) {
  const { t } = useTranslation();
  return (
    <Field.Root>
      <Switch
        checked={customGpt.botStarts ?? false}
        onChange={(event) =>
          updateCustomGpt(customGpt.id, {
            botStarts: event.target.checked,
          })
        }
      >
        {t("custom_gpt_bot_starts")}
      </Switch>
      <Field.HelperText>{t("custom_gpt_bot_starts_help")}</Field.HelperText>
    </Field.Root>
  );
}

function CustomGptCard({
  customGpt,
  updateCustomGpt,
  removeCustomGpt,
  duplicateCustomGpt,
  moveCustomGpt,
  isFirst,
  isLast,
  isDefault,
  setDefaultCustomGpt,
}: CustomGptCardProps) {
  const { t } = useTranslation();
  const { registry } = useFileSearchRegistry();

  /** Same export for the file download and the share link. */
  const getExportData = () => {
    // Collections are exported by name only, as a hint for the recipient.
    const knownStores = listFileSearchStores(registry.tools);
    const collectionNames = (customGpt.knowledgeStoreIds ?? []).flatMap((id) =>
      knownStores.filter((store) => store.id === id).map((store) => store.name),
    );
    return serializeCustomGpt(customGpt, collectionNames, new Date());
  };

  const exportGpt = () => {
    downloadJsonFile(
      customGptExportFileName(customGpt.name),
      JSON.stringify(getExportData(), null, 2),
    );
  };

  return (
    <Card.Root variant="outline">
      <Card.Header paddingBlockEnd="0">
        <HStack gap="2" minW="0">
          <CustomGptIcon customGpt={customGpt} size="md" />
          <Text fontWeight="semibold" minW="0" truncate>
            {customGpt.name || t("custom_gpt_default_name")}
          </Text>
        </HStack>
      </Card.Header>
      <Card.Body>
        <Stack gap="4">
          <CustomGptNameField {...{ customGpt, updateCustomGpt }} />
          <CustomGptAppearanceField {...{ customGpt, updateCustomGpt }} />
          <CustomGptPromptField {...{ customGpt, updateCustomGpt }} />
          <CustomGptModelField {...{ customGpt, updateCustomGpt }} />
          <CustomGptReasoningField {...{ customGpt, updateCustomGpt }} />
          <CustomGptToolsField {...{ customGpt, updateCustomGpt }} />
          <CustomGptKnowledgeField {...{ customGpt, updateCustomGpt }} />
          <CustomGptSharePurposeField {...{ customGpt, updateCustomGpt }} />
          <CustomGptShareTitleField {...{ customGpt, updateCustomGpt }} />
          <CustomGptBotStartsField {...{ customGpt, updateCustomGpt }} />
          <HStack
            justify="space-between"
            gap="2"
            flexWrap="wrap"
            // Only the first card is a tour target, so the tour finds one element.
            data-tour={isFirst ? "custom-gpt-card-actions" : undefined}
          >
            <HStack gap="2">
              <Button
                variant={customGpt.favorite ? "subtle" : "outline"}
                colorPalette={customGpt.favorite ? "yellow" : undefined}
                aria-pressed={customGpt.favorite ?? false}
                onClick={() => {
                  updateCustomGpt(customGpt.id, {
                    favorite: customGpt.favorite ? undefined : true,
                  });
                }}
                data-testid="CustomGptFavoriteBtn"
              >
                <LuStar fill={customGpt.favorite ? "currentColor" : "none"} />{" "}
                {t("custom_gpt_favorite")}
              </Button>
              <Button
                variant={isDefault ? "subtle" : "outline"}
                colorPalette={isDefault ? "blue" : undefined}
                aria-pressed={isDefault}
                onClick={() => {
                  setDefaultCustomGpt(isDefault ? undefined : customGpt.id);
                }}
                data-testid="CustomGptDefaultShareBtn"
              >
                <LuShare2 /> {t("custom_gpt_default_share")}
              </Button>
              <Button
                variant="outline"
                disabled={isFirst}
                onClick={() => {
                  moveCustomGpt(customGpt.id, "up");
                }}
                data-testid="CustomGptMoveUpBtn"
              >
                <LuArrowUp /> {t("custom_gpt_move_up")}
              </Button>
              <Button
                variant="outline"
                disabled={isLast}
                onClick={() => {
                  moveCustomGpt(customGpt.id, "down");
                }}
                data-testid="CustomGptMoveDownBtn"
              >
                <LuArrowDown /> {t("custom_gpt_move_down")}
              </Button>
            </HStack>
            <HStack gap="2" flexWrap="wrap">
              <CustomGptShareDialog
                customGpt={customGpt}
                getExportData={getExportData}
              />
              <Button
                variant="outline"
                onClick={exportGpt}
                data-testid="CustomGptExportBtn"
              >
                <LuDownload /> {t("custom_gpt_export")}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  duplicateCustomGpt(customGpt.id);
                }}
                data-testid="CustomGptDuplicateBtn"
              >
                <LuCopy /> {t("custom_gpt_duplicate")}
              </Button>
              <Button
                variant="outline"
                colorPalette="red"
                onClick={() => {
                  removeCustomGpt(customGpt.id);
                }}
              >
                <MdDeleteOutline /> {t("custom_gpt_delete")}
              </Button>
            </HStack>
          </HStack>
        </Stack>
      </Card.Body>
    </Card.Root>
  );
}

export function CustomGptSettings() {
  const { t } = useTranslation();
  const {
    customGpts,
    updateCustomGpt,
    addCustomGpt,
    removeCustomGpt,
    importCustomGpt,
    duplicateCustomGpt,
    moveCustomGpt,
    defaultCustomGptId,
    setDefaultCustomGpt,
  } = useCustomGpts();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImportFile = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    // Allow choosing the same file again.
    event.target.value = "";
    if (!file) return;
    try {
      const { gpt, knowledge } = parseCustomGptImport(
        await file.text(),
        uuidv7(),
      );
      importCustomGpt(gpt);
      toaster.create({
        title: t("custom_gpt_import_success", {
          name: gpt.name || t("custom_gpt_default_name"),
        }),
        type: "success",
        duration: 4000,
      });
      if (knowledge && knowledge.collectionNames.length > 0) {
        toaster.create({
          title: t("custom_gpt_import_knowledge_hint_title"),
          description: t("custom_gpt_import_knowledge_hint", {
            names: knowledge.collectionNames.join(", "),
          }),
          type: "info",
          duration: 10000,
        });
      }
    } catch (error) {
      console.error("Could not import custom GPT: %o", error);
      const code =
        error instanceof CustomGptImportError ? error.code : "invalid_json";
      toaster.create({
        title: t("custom_gpt_import_failed"),
        description: t(`custom_gpt_import_error_${code}`),
        type: "error",
        duration: 6000,
      });
    }
  };

  return (
    <Stack gap="3" paddingBlockStart="2em" data-tour="custom-gpt-settings">
      <Heading size="md">{t("custom_gpts")}</Heading>
      <Text>{t("custom_gpts_help")}</Text>

      {customGpts.map((customGpt, index) => (
        <CustomGptCard
          key={customGpt.id}
          customGpt={customGpt}
          updateCustomGpt={updateCustomGpt}
          removeCustomGpt={removeCustomGpt}
          duplicateCustomGpt={duplicateCustomGpt}
          moveCustomGpt={moveCustomGpt}
          isFirst={index === 0}
          isLast={index === customGpts.length - 1}
          isDefault={customGpt.id === defaultCustomGptId}
          setDefaultCustomGpt={setDefaultCustomGpt}
        />
      ))}

      <HStack gap="2" flexWrap="wrap" data-tour="custom-gpt-add">
        <Button variant="outline" onClick={addCustomGpt}>
          <MdAdd /> {t("custom_gpt_add")}
        </Button>
        <Button
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
          data-testid="CustomGptImportBtn"
        >
          <LuUpload /> {t("custom_gpt_import")}
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event) => {
            void handleImportFile(event);
          }}
          data-testid="CustomGptImportInput"
        />
      </HStack>
    </Stack>
  );
}
