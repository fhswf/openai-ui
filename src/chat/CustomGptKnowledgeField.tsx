import React, { useEffect, useState } from "react";
import { Field, Stack, Text } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { Switch } from "../components/ui/switch";
import { Checkbox } from "../components/ui/checkbox";
import { useGlobal } from "./context";
import {
  listFileSearchStores,
  registerVectorStore,
  syncFileSearchRegistry,
} from "./utils/fileSearch";
import { useFileSearchRegistry } from "./hooks/useFileSearchRegistry";
import {
  isVectorStoreAccessDenied,
  listVectorStores,
} from "./service/vectorStores";
import type { CustomGptFieldProps } from "./customGptEditorTypes";

interface StoreEntry {
  id: string;
  name: string;
}

type LoadError = "access_denied" | "failed" | null;

/** Loads the collections from the server and keeps the registry in sync. */
function useKnowledgeStores(enabled: boolean, gptStoreIds: string[]) {
  const { options } = useGlobal();
  const { registry, updateRegistry } = useFileSearchRegistry();
  const [serverStores, setServerStores] = useState<StoreEntry[] | null>(null);
  const [loadError, setLoadError] = useState<LoadError>(null);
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

interface KnowledgeStoreListProps extends CustomGptFieldProps {
  gptStoreIds: string[];
  stores: StoreEntry[];
  loadError: LoadError;
}

/** Checkboxes for the collections, plus deleted or unreachable ones. */
function KnowledgeStoreList({
  customGpt,
  updateCustomGpt,
  gptStoreIds,
  stores,
  loadError,
}: KnowledgeStoreListProps) {
  const { t } = useTranslation();
  const { updateRegistry } = useFileSearchRegistry();
  // Without access the selection is kept but cannot be changed.
  const accessDenied = loadError === "access_denied";
  const unreachableLabel = (
    <Text as="span" color="fg.muted" fontSize="xs">
      ({t("vector_store_unreachable")})
    </Text>
  );
  // Collections the GPT still lists although they were deleted.
  const missingStoreIds = gptStoreIds.filter(
    (id) => !stores.some((store) => store.id === id),
  );

  const setStore = (id: string, checked: boolean) => {
    const otherIds = gptStoreIds.filter((storeId) => storeId !== id);
    updateCustomGpt(customGpt.id, {
      knowledgeStoreIds: checked ? [...otherIds, id] : otherIds,
    });
  };

  return (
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
      {!loadError && stores.length === 0 && missingStoreIds.length === 0 && (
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
            const checked = event.checked === true;
            if (checked) {
              updateRegistry((current) => registerVectorStore(current, store));
            }
            setStore(store.id, checked);
          }}
          data-testid={`CustomGptKnowledgeStore-${store.id}`}
        >
          {store.name} {accessDenied && unreachableLabel}
        </Checkbox>
      ))}
      {missingStoreIds.map((id) =>
        accessDenied ? (
          <Checkbox key={id} checked disabled>
            {t("custom_gpt_knowledge_store")} {unreachableLabel}
          </Checkbox>
        ) : (
          <Checkbox
            key={id}
            checked
            onCheckedChange={() => {
              setStore(id, false);
            }}
            data-testid="CustomGptMissingKnowledgeStore"
          >
            <Text as="span" color="fg.muted" textDecoration="line-through">
              {t("custom_gpt_knowledge_store")}
            </Text>{" "}
            <Text as="span" color="fg.muted" fontSize="xs">
              ({t("custom_gpt_not_available")})
            </Text>
          </Checkbox>
        ),
      )}
    </Stack>
  );
}

function KnowledgeOnlySwitch({
  customGpt,
  updateCustomGpt,
}: CustomGptFieldProps) {
  const { t } = useTranslation();
  return (
    <Field.Root paddingBlockStart="2">
      <Switch
        checked={customGpt.knowledgeOnly ?? false}
        onCheckedChange={(event) => {
          updateCustomGpt(customGpt.id, {
            knowledgeOnly: event.checked || undefined,
          });
        }}
        data-testid="CustomGptKnowledgeOnlySwitch"
      >
        {t("custom_gpt_knowledge_only")}
      </Switch>
      <Field.HelperText>{t("custom_gpt_knowledge_only_help")}</Field.HelperText>
    </Field.Root>
  );
}

export function CustomGptKnowledgeField({
  customGpt,
  updateCustomGpt,
}: CustomGptFieldProps) {
  const { t } = useTranslation();
  const { isInChat } = useFileSearchRegistry();
  const gptStoreIds = customGpt.knowledgeStoreIds;
  const { stores, loadError } = useKnowledgeStores(
    gptStoreIds !== undefined,
    gptStoreIds ?? [],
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
        <KnowledgeStoreList
          {...{ customGpt, updateCustomGpt, gptStoreIds, stores, loadError }}
        />
      )}
      {gptStoreIds && gptStoreIds.length > 0 && (
        <KnowledgeOnlySwitch {...{ customGpt, updateCustomGpt }} />
      )}
    </Stack>
  );
}
