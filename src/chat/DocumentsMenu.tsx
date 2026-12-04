import React, { useState } from "react";
import { HStack, Menu, Portal, Text } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { LuChevronRight, LuInfo } from "react-icons/lu";
import { useGlobal } from "./context";
import { useFileSearchRegistry } from "./hooks/useFileSearchRegistry";
import { useActiveCustomGpt, useCustomGpts } from "./hooks/useCustomGpts";
import {
  isVectorStoreAccessDenied,
  listVectorStores,
} from "./service/vectorStores";
import {
  listFileSearchStores,
  registerVectorStore,
  setVectorStoreInChat,
  syncFileSearchRegistry,
} from "./utils/fileSearch";

interface StoreEntry {
  id: string;
  name: string;
}

interface DocumentsMenuProps {
  onManage: VoidFunction;
}

/**
 * Submenu of the chat options menu listing the user's document collections
 * (vector stores) as toggles, plus an entry to open the management dialog.
 * In chats with a custom GPT that has its own collections, it shows and edits
 * the GPT's collections instead of the global selection.
 */
export function DocumentsMenu({ onManage }: DocumentsMenuProps) {
  const { t } = useTranslation();
  const { options } = useGlobal();
  const { registry, updateRegistry, isInChat } = useFileSearchRegistry();
  const activeGpt = useActiveCustomGpt();
  const { updateCustomGpt } = useCustomGpts();
  const gptStoreIds = activeGpt?.knowledgeStoreIds;
  const [stores, setStores] = useState<StoreEntry[] | null>(null);
  // Set when the server refused the key (e.g. no AI-Hub key): the known
  // collections are shown but cannot be toggled.
  const [accessDenied, setAccessDenied] = useState(false);

  const loadStores = async () => {
    try {
      const loaded = await listVectorStores(options);
      const entries = loaded.map(({ id, name }) => ({ id, name }));
      setStores(entries);
      setAccessDenied(false);
      updateRegistry((current) =>
        syncFileSearchRegistry(current, entries, gptStoreIds ?? [])
      );
    } catch (error) {
      // Fall back to the collections known from the tool registry.
      console.error("Could not load vector stores: %o", error);
      setStores(null);
      setAccessDenied(isVectorStoreAccessDenied(error));
    }
  };

  const isChecked = (storeId: string) =>
    gptStoreIds ? gptStoreIds.includes(storeId) : isInChat(storeId);

  const toggleStore = (store: StoreEntry, checked: boolean) => {
    if (activeGpt && gptStoreIds) {
      const otherIds = gptStoreIds.filter((id) => id !== store.id);
      if (checked) {
        updateRegistry((current) => registerVectorStore(current, store));
      }
      updateCustomGpt(activeGpt.id, {
        knowledgeStoreIds: checked ? [...otherIds, store.id] : otherIds,
      });
      return;
    }
    updateRegistry((current) => setVectorStoreInChat(current, store, checked));
  };

  const entries = stores ?? listFileSearchStores(registry.tools);

  return (
    <Menu.Root
      positioning={{ placement: "right-start", gutter: 2 }}
      onOpenChange={(event) => {
        if (event.open) void loadStores();
      }}
    >
      <Menu.TriggerItem
        data-testid="documents-menu-trigger"
        data-tour="documents-menu-trigger"
      >
        {t("documents_menu")} <LuChevronRight />
      </Menu.TriggerItem>
      <Portal>
        <Menu.Positioner>
          <Menu.Content
            _open={{ animation: "none" }}
            _closed={{ animation: "none" }}
          >
            <Menu.Item
              value="manage_vector_stores"
              onClick={onManage}
              data-testid="vector-stores-manage"
            >
              {t("vector_stores_manage_short")}
            </Menu.Item>
            {entries.length > 0 && <Menu.Separator />}
            {entries.map((store) => (
              <Menu.CheckboxItem
                key={store.id}
                value={store.id}
                checked={isChecked(store.id)}
                disabled={accessDenied}
                // Keep the menu open to toggle several collections at once.
                closeOnSelect={false}
                onCheckedChange={(checked) => {
                  toggleStore(store, checked);
                }}
                data-testid={`documents-menu-store-${store.id}`}
              >
                <Menu.ItemIndicator />
                {store.name}
                {accessDenied && ` (${t("vector_store_unreachable")})`}
              </Menu.CheckboxItem>
            ))}
            {activeGpt && gptStoreIds && (
              <>
                <Menu.Separator />
                <HStack
                  px="3"
                  py="2"
                  gap="2"
                  maxW="20rem"
                  color="fg.muted"
                  fontSize="xs"
                  data-testid="DocumentsMenuGptHint"
                >
                  <LuInfo aria-hidden="true" />
                  <Text minW="0" wordBreak="break-word">
                    {t("custom_gpt_model_saved_hint", {
                      name: activeGpt.name || t("custom_gpt_default_name"),
                    })}
                  </Text>
                </HStack>
              </>
            )}
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
}
