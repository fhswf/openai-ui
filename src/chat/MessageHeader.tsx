import React, { useEffect, useRef, useState } from "react";
import type { TFunction } from "i18next";
import {
  Tool,
  App,
  McpAuthConfig,
  OpenAIOptions,
  GlobalActions,
  OptionActionType,
} from "./context/types";
import {
  Avatar,
  HStack,
  Stack,
  Text,
  Progress,
  IconButton,
  Button,
  Menu,
  Popover,
  Heading,
  Separator,
} from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { IoLogoMarkdown } from "react-icons/io5";
import { BiSolidFileJson } from "react-icons/bi";
import {
  LuDownload,
  LuEllipsis,
  LuInfo,
  LuMessageSquarePlus,
  LuMenu,
  LuSettings,
  LuSlidersHorizontal,
} from "react-icons/lu";
import { MdVpnKey } from "react-icons/md";
import { useGlobal } from "./context";
import { useApps } from "./apps/context";
import { useActiveCustomGpt, useCustomGpts, useMessage } from "./hooks";
import { classnames } from "../components/utils";
import styles from "./style/menu.module.less";
import chatStyles from "./style/chat.module.less";
import { MessageMenu } from "./MessageMenu";
import { CustomGptIcon } from "./CustomGptIcon";
import { ImageGenerationSettingsDialog } from "./ImageGenerationSettingsDialog";
import {
  McpServicesDialog,
  McpServicesMenu,
  ToolOptionsGroup,
} from "./McpServiceComponents";
import { GitHubMenu } from "./GitHubMenu";
import { UsageInformationDialog } from "./UsageInformationDialog";
import { VectorStoresDialog } from "./VectorStoresDialog";
import { AiHubTermsDialog } from "./AiHubTermsDialog";
import { AiHubLoginStatus } from "./AiHubLoginHint";
import type { AiHubBudget } from "./service/aiHub";
import { isMcpAuthorizationIncomplete, useMcpAuth } from "./hooks/useMcpAuth";
import { useAiHubActivation } from "./hooks/useAiHubActivation";
import { useAiHubBudget } from "./hooks/useAiHubBudget";
import {
  ApprovalOptions,
  buildMcpTools,
  createDeleteMcpServiceHandler,
  createEditToolHandler,
  createEmptyMcpToolForm,
  createOpenMcpEditorHandler,
  createSaveMcpServiceHandler,
  createToolChangeHandler,
  EditToolRequest,
  ensureToolCollections,
  getApprovalOptions,
  getNormalizedTools,
  McpToolFormState,
  McpToolMap,
  ToolChangeRequest,
} from "./utils/mcpServices";
import { DocumentsMenu } from "./DocumentsMenu";
import { ChatShareDialog } from "./ChatShareDialog";
import { toaster } from "../components/ui/toaster";

import "../assets/icon/style.css";

interface CategoryItem {
  id: number;
  icon: string;
}
function logout(): void {
  console.log("Logout");
  globalThis.location.assign(import.meta.env.VITE_LOGOUT_URL || "/");
}

interface ToolbarToggleButtonProps {
  onOpenNavigation?: VoidFunction;
  navigationOpen?: boolean;
}

function ToolbarToggleButton({
  onOpenNavigation,
  navigationOpen = false,
}: ToolbarToggleButtonProps) {
  const { t } = useTranslation();
  const label = navigationOpen ? t("hide_sidebar") : t("show_sidebar");

  if (!onOpenNavigation) return null;

  return (
    <IconButton
      hideFrom="md"
      variant="ghost"
      aria-label={label}
      aria-expanded={navigationOpen}
      aria-controls="mobile-chat-navigation"
      title={label}
      data-tour="mobile-navigation-trigger"
      className={chatStyles["mobile-nav-toggle"]}
      onClick={onOpenNavigation}
    >
      <LuMenu />
    </IconButton>
  );
}

interface HeaderTitleBlockProps {
  messages?: { role: string }[];
  title?: string;
}

function HeaderTitleBlock({ messages, title }: HeaderTitleBlockProps) {
  const { t } = useTranslation();
  const count = messages?.filter((item) => item.role !== "system").length;

  return (
    <Stack
      flexGrow={1}
      gap="1px"
      paddingInlineStart={2}
      minWidth={0}
      className={chatStyles["chat-header-title"]}
    >
      <Text className={chatStyles["chat-header-brand"]} title={t("chatbot_title")}>
        {t("chatbot_title")}
      </Text>
      <Heading
        data-testid="HeaderTitle"
        textStyle="lg"
        title={title}
        className={chatStyles["chat-title-text"]}
      >
        {title}
      </Heading>
      <Text textStyle="xs" className={chatStyles["chat-header-count"]}>
        {t("count_messages", { count })}
      </Text>
    </Stack>
  );
}

function HeaderActionItem({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const handleLabelClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const actionButton = Array.from(
      event.currentTarget.parentElement?.querySelectorAll("button") ?? []
    ).find((button) => button !== event.currentTarget);
    actionButton?.click();
  };

  return (
    <div className={chatStyles["header-action-item"]}>
      <button
        type="button"
        aria-label={label}
        className={chatStyles["header-action-label"]}
        data-header-action-label
        onClick={handleLabelClick}
      >
        {label}
      </button>
      {children}
    </div>
  );
}

interface ChatOptionsMenuProps {
  openai: OpenAIOptions;
  setOptions: GlobalActions["setOptions"];
  user: Record<string, unknown> | null;
}

interface ChatOptionsMenuStateArgs extends ChatOptionsMenuProps {
  t: TFunction;
}

interface ChatOptionsMenuState {
  approvalOptions: ApprovalOptions;
  authorizationIncomplete: boolean;
  consentPromptOpen: boolean;
  contentRef: React.RefObject<HTMLDivElement | null>;
  dialogOpen: boolean;
  form: McpToolFormState;
  handleDeleteTool: React.Dispatch<string>;
  handleEditTool: React.Dispatch<EditToolRequest>;
  handleOpenMcp: VoidFunction;
  handleSave: VoidFunction;
  handleToolChange: React.Dispatch<ToolChangeRequest>;
  mcpTools: McpToolMap;
  setDialogOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setForm: React.Dispatch<React.SetStateAction<McpToolFormState>>;
  tools: Map<string, Tool>;
  toolsEnabled: Set<string>;
}

interface ChatOptionsMenuCollections {
  approvalOptions: ApprovalOptions;
  authorizationIncomplete: boolean;
  mcpAuthConfigs: Map<string, McpAuthConfig>;
  mcpTools: McpToolMap;
  tools: Map<string, Tool>;
  toolsEnabled: Set<string>;
}

interface ChatOptionsMenuHandlers {
  handleDeleteTool: React.Dispatch<string>;
  handleEditTool: React.Dispatch<EditToolRequest>;
  handleOpenMcp: VoidFunction;
  handleSave: VoidFunction;
  handleToolChange: React.Dispatch<ToolChangeRequest>;
}

interface ChatOptionsMenuHandlersArgs extends ChatOptionsMenuCollections {
  editingKey: string | null;
  form: McpToolFormState;
  getAuthorization: ReturnType<typeof useMcpAuth>["getAuthorization"];
  openai: OpenAIOptions;
  setConsentPromptOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setDialogOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setEditingKey: React.Dispatch<React.SetStateAction<string | null>>;
  setForm: React.Dispatch<React.SetStateAction<McpToolFormState>>;
  setOptions: GlobalActions["setOptions"];
  t: TFunction;
}

interface ChatOptionsMenuStateBuilderArgs {
  collections: ChatOptionsMenuCollections;
  consentPromptOpen: boolean;
  contentRef: React.RefObject<HTMLDivElement | null>;
  dialogOpen: boolean;
  form: McpToolFormState;
  handlers: ChatOptionsMenuHandlers;
  setDialogOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setForm: React.Dispatch<React.SetStateAction<McpToolFormState>>;
}

interface ChatOptionsMenuContentProps {
  mcpTools: McpToolMap;
  onConfigureImageGeneration: VoidFunction;
  onEditMcp: VoidFunction;
  onManageVectorStores: VoidFunction;
  onToolChange: React.Dispatch<ToolChangeRequest>;
  openai: OpenAIOptions;
  setOptions: GlobalActions["setOptions"];
  tools: Map<string, Tool>;
  toolsEnabled: Set<string>;
  /** Set when the menu shows and edits the tools of a custom GPT. */
  customGptName?: string;
}

function ChatOptionsMenuContent({
  customGptName,
  mcpTools,
  onConfigureImageGeneration,
  onEditMcp,
  onManageVectorStores,
  onToolChange,
  openai,
  setOptions,
  tools,
  toolsEnabled,
}: ChatOptionsMenuContentProps) {
  const { t } = useTranslation();

  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <IconButton
          variant="ghost"
          title={t("chat_options")}
          data-testid="chat-options-btn"
          data-tour="chat-options-trigger"
        >
          <LuSlidersHorizontal aria-label={t("chat_options")} />
        </IconButton>
      </Menu.Trigger>
      <Menu.Positioner>
        <Menu.Content>
          <ToolOptionsGroup
            tools={tools}
            toolsEnabled={toolsEnabled}
            onToolChange={onToolChange}
            onConfigureImageGeneration={onConfigureImageGeneration}
          />
          <McpServicesMenu
            mcpTools={mcpTools}
            toolsEnabled={toolsEnabled}
            onEditMcp={onEditMcp}
            onToolChange={onToolChange}
          />
          {customGptName && (
            <>
              <Separator />
              <HStack
                px="3"
                py="2"
                gap="2"
                maxW="20rem"
                color="fg.muted"
                fontSize="xs"
                data-testid="ChatOptionsGptHint"
              >
                <LuInfo aria-hidden="true" />
                <Text minW="0" wordBreak="break-word">
                  {t("custom_gpt_model_saved_hint", { name: customGptName })}
                </Text>
              </HStack>
              <Separator />
            </>
          )}
          <DocumentsMenu onManage={onManageVectorStores} />
        </Menu.Content>
      </Menu.Positioner>
    </Menu.Root>
  );
}

function getChatOptionsMenuCollections(args: {
  form: McpToolFormState;
  openai: OpenAIOptions;
  setOptions: GlobalActions["setOptions"];
  t: TFunction;
}): ChatOptionsMenuCollections {
  const tools = getNormalizedTools(args.openai, args.setOptions);
  const { toolsEnabled, mcpAuthConfigs } = ensureToolCollections(args.openai);

  return {
    approvalOptions: getApprovalOptions(args.t),
    authorizationIncomplete: isMcpAuthorizationIncomplete(args.form.authConfig),
    mcpAuthConfigs,
    mcpTools: buildMcpTools(tools),
    tools,
    toolsEnabled,
  };
}

function createChatOptionsMenuHandlers(
  args: ChatOptionsMenuHandlersArgs
): ChatOptionsMenuHandlers {
  const handleEditTool = createEditToolHandler({
    mcpAuthConfigs: args.mcpAuthConfigs,
    setConsentPromptOpen: args.setConsentPromptOpen,
    setDialogOpen: args.setDialogOpen,
    setEditingKey: args.setEditingKey,
    setForm: args.setForm,
  });
  const handleToolChange = createToolChangeHandler({
    collections: args,
    onEditTool: handleEditTool,
    setOptions: args.setOptions,
  });

  return {
    handleDeleteTool: createDeleteMcpServiceHandler(args),
    handleEditTool,
    handleOpenMcp: createOpenMcpEditorHandler(args),
    handleSave: createSaveMcpServiceHandler(args),
    handleToolChange,
  };
}

function buildChatOptionsMenuState(
  args: ChatOptionsMenuStateBuilderArgs
): ChatOptionsMenuState {
  return {
    approvalOptions: args.collections.approvalOptions,
    authorizationIncomplete: args.collections.authorizationIncomplete,
    consentPromptOpen: args.consentPromptOpen,
    contentRef: args.contentRef,
    dialogOpen: args.dialogOpen,
    form: args.form,
    handleDeleteTool: args.handlers.handleDeleteTool,
    handleEditTool: args.handlers.handleEditTool,
    handleOpenMcp: args.handlers.handleOpenMcp,
    handleSave: args.handlers.handleSave,
    handleToolChange: args.handlers.handleToolChange,
    mcpTools: args.collections.mcpTools,
    setDialogOpen: args.setDialogOpen,
    setForm: args.setForm,
    tools: args.collections.tools,
    toolsEnabled: args.collections.toolsEnabled,
  };
}

function useChatOptionsMenuState({
  openai,
  setOptions,
  t,
  user,
}: ChatOptionsMenuStateArgs): ChatOptionsMenuState {
  const { getAuthorization } = useMcpAuth(user);
  const contentRef = useRef<HTMLDivElement>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [consentPromptOpen, setConsentPromptOpen] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [form, setForm] = useState(createEmptyMcpToolForm());

  React.useEffect(() => {
    if (!dialogOpen) {
      setConsentPromptOpen(false);
    }
  }, [dialogOpen]);

  const collections = getChatOptionsMenuCollections({
    form,
    openai,
    setOptions,
    t,
  });
  const handlers = createChatOptionsMenuHandlers({
    ...collections,
    editingKey,
    form,
    getAuthorization,
    openai,
    setConsentPromptOpen,
    setEditingKey,
    setOptions,
    setDialogOpen,
    setForm,
    t,
  });

  return buildChatOptionsMenuState({
    collections,
    consentPromptOpen,
    contentRef,
    dialogOpen,
    form,
    handlers,
    setDialogOpen,
    setForm,
  });
}

/**
 * In chats with a custom GPT that sets its own tools, the tool menu shows and
 * edits the GPT's tools instead of the global selection.
 */
function useCustomGptToolSelection(menuState: ChatOptionsMenuState) {
  const { t } = useTranslation();
  const activeGpt = useActiveCustomGpt();
  const { updateCustomGpt } = useCustomGpts();
  const gptTools = activeGpt?.tools;

  if (!activeGpt || !gptTools) {
    return {
      customGptName: undefined,
      onToolChange: menuState.handleToolChange,
      toolsEnabled: menuState.toolsEnabled,
    };
  }

  const onToolChange: React.Dispatch<ToolChangeRequest> = ({
    checkedChange,
    key,
  }) => {
    const checked =
      typeof checkedChange === "boolean"
        ? checkedChange
        : checkedChange.checked === true;
    const otherTools = gptTools.filter((tool) => tool !== key);
    updateCustomGpt(activeGpt.id, {
      tools: checked ? [...otherTools, key] : otherTools,
    });
  };

  return {
    customGptName: activeGpt.name || t("custom_gpt_default_name"),
    onToolChange,
    toolsEnabled: new Set(gptTools),
  };
}

function ChatOptionsMenu({ openai, setOptions, user }: ChatOptionsMenuProps) {
  const { t } = useTranslation();
  const menuState = useChatOptionsMenuState({ openai, setOptions, t, user });
  const toolSelection = useCustomGptToolSelection(menuState);
  const [vectorStoresOpen, setVectorStoresOpen] = useState(false);
  const [imageGenerationSettingsOpen, setImageGenerationSettingsOpen] =
    useState(false);
  const imageGenerationTool = menuState.tools.get("Image Generation");
  const partialImages =
    imageGenerationTool?.type === "image_generation"
      ? imageGenerationTool.partial_images ?? 2
      : 2;
  const updatePartialImages = (value: number) => {
    if (imageGenerationTool?.type !== "image_generation") return;
    const tools = new Map(menuState.tools);
    tools.set("Image Generation", {
      ...imageGenerationTool,
      partial_images: value,
    });
    setOptions({ type: OptionActionType.OPENAI, data: { tools } });
  };

  return (
    <>
      <ChatOptionsMenuContent
        customGptName={toolSelection.customGptName}
        mcpTools={menuState.mcpTools}
        onConfigureImageGeneration={() =>
          setImageGenerationSettingsOpen(true)
        }
        onEditMcp={menuState.handleOpenMcp}
        onManageVectorStores={() => setVectorStoresOpen(true)}
        onToolChange={toolSelection.onToolChange}
        openai={openai}
        setOptions={setOptions}
        tools={menuState.tools}
        toolsEnabled={toolSelection.toolsEnabled}
      />

      <McpServicesDialog
        approvalOptions={menuState.approvalOptions}
        authorizationIncomplete={menuState.authorizationIncomplete}
        consentPromptOpen={menuState.consentPromptOpen}
        contentRef={menuState.contentRef}
        form={menuState.form}
        mcpTools={menuState.mcpTools}
        onDeleteTool={menuState.handleDeleteTool}
        onEditTool={menuState.handleEditTool}
        onOpenChange={menuState.setDialogOpen}
        onSave={menuState.handleSave}
        onToolChange={toolSelection.onToolChange}
        open={menuState.dialogOpen}
        setForm={menuState.setForm}
        toolsEnabled={toolSelection.toolsEnabled}
        user={user}
      />

      <VectorStoresDialog
        open={vectorStoresOpen}
        onOpenChange={setVectorStoresOpen}
      />

      <ImageGenerationSettingsDialog
        open={imageGenerationSettingsOpen}
        onOpenChange={setImageGenerationSettingsOpen}
        partialImages={partialImages}
        onPartialImagesChange={updatePartialImages}
      />
    </>
  );
}

interface NewChatMenuProps {
  apps: App[];
  category: CategoryItem[];
  newChat: GlobalActions["newChat"];
}

function NewChatMenu({ apps, category, newChat }: NewChatMenuProps) {
  const { t } = useTranslation();

  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <Button
          variant="subtle"
          size="sm"
          title={t("new_chat")}
          aria-label={t("new_chat")}
          className={chatStyles["new-chat-button"]}
        >
          <LuMessageSquarePlus aria-hidden="true" />
          <span className={chatStyles["new-chat-label"]}>{t("new_chat")}</span>
        </Button>
      </Menu.Trigger>
      <Menu.Content>
        <Menu.ItemGroup title={t("new_chat")}>
          {apps.map((app, index) => {
            const cat = category.find((item) => item.id == app.category);

            return (
              <Menu.Item
                key={app.id}
                onClick={() => {
                  newChat(app);
                }}
                value={String(app.id)}
                aria-keyshortcuts={String(index)}
              >
                {app.isCustomGpt ? (
                  <CustomGptIcon customGpt={app} />
                ) : (
                  <span
                    className={classnames(styles.icon, `ico - ${cat?.icon} `)}
                  ></span>
                )}{" "}
                {app.title}
              </Menu.Item>
            );
          })}
        </Menu.ItemGroup>
      </Menu.Content>
    </Menu.Root>
  );
}

interface AssistantSettingsButtonProps {
  mode: string;
  showSettings: GlobalActions["showSettings"];
}

function AssistantSettingsButton({
  mode,
  showSettings,
}: AssistantSettingsButtonProps) {
  const { t } = useTranslation();

  if (mode !== "assistant") {
    return null;
  }

  return (
    <IconButton
      variant="ghost"
      title={t("chat_settings")}
      onClick={showSettings}
    >
      <LuSettings />
    </IconButton>
  );
}

interface DownloadThreadMenuProps {
  downloadThread: GlobalActions["downloadThread"];
}

function DownloadThreadMenu({ downloadThread }: DownloadThreadMenuProps) {
  const { t } = useTranslation();

  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <IconButton variant="ghost" title={t("download_thread")}>
          <LuDownload aria-label={t("download_thread")} />
        </IconButton>
      </Menu.Trigger>
      <Menu.Content>
        <Menu.Item
          value="json"
          onClick={() => {
            downloadThread("json");
          }}
        >
          <BiSolidFileJson /> {t("download_json")}
        </Menu.Item>
        <Menu.Item
          value="markdown"
          onClick={() => {
            downloadThread("markdown");
          }}
        >
          <IoLogoMarkdown /> {t("download_markdown")}
        </Menu.Item>
      </Menu.Content>
    </Menu.Root>
  );
}

interface AiHubBudgetUsageProps {
  budget: AiHubBudget | null;
  hasError: boolean;
  isLoading: boolean;
}

function formatAiHubCurrency(value: number) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
  }).format(value);
}

function getAiHubBudgetUsagePercentage(budget: AiHubBudget) {
  if (budget.max_budget_in_team <= 0) {
    return 0;
  }
  const percentage = (budget.spend / budget.max_budget_in_team) * 100;
  return Math.min(100, Math.max(0, percentage));
}

function AiHubBudgetUsage({
  budget,
  hasError,
  isLoading,
}: AiHubBudgetUsageProps) {
  const { t } = useTranslation();

  if (isLoading) {
    return <Text fontSize="sm">{t("ai_hub_budget_loading")}</Text>;
  }
  if (hasError) {
    return (
      <Text fontSize="sm" color="red.600">
        {t("ai_hub_budget_unavailable")}
      </Text>
    );
  }
  if (!budget) {
    return null;
  }

  return (
    <>
      <Text fontSize="sm">
        {t("ai_hub_budget_spent", {
          spend: formatAiHubCurrency(budget.spend),
          budget: formatAiHubCurrency(budget.max_budget_in_team),
        })}
      </Text>
      <Progress.Root
        size="sm"
        value={getAiHubBudgetUsagePercentage(budget)}
        colorPalette="blue"
        aria-label={t("ai_hub_budget_usage")}
      >
        <Progress.Track>
          <Progress.Range />
        </Progress.Track>
      </Progress.Root>
      <Text fontSize="sm">
        {t("ai_hub_budget_remaining", {
          available: formatAiHubCurrency(budget.available),
        })}
      </Text>
    </>
  );
}

function AiHubBudgetSection({
  budget,
  hasError,
  isLoading,
}: AiHubBudgetUsageProps) {
  const { t } = useTranslation();

  return (
    <Stack
      gap={1}
      borderTopWidth="1px"
      borderTopColor="gray.200"
      paddingTop={2}
      data-testid="AiHubBudget"
    >
      <Text fontSize="sm" color="green.600">
        {t("ai_hub_budget_active")}
      </Text>
      <Text fontSize="sm" fontWeight="semibold">
        {t("ai_hub_budget_usage")}
      </Text>
      <AiHubBudgetUsage
        budget={budget}
        hasError={hasError}
        isLoading={isLoading}
      />
    </Stack>
  );
}

function AiHubBudgetButton({
  aiHub,
}: {
  aiHub: ReturnType<typeof useAiHubActivation>;
}) {
  const { t } = useTranslation();

  return (
    <>
      <Button
        colorPalette="green"
        onClick={aiHub.isUsingAiHubBudget ? aiHub.stop : aiHub.start}
        loading={aiHub.isActivating || aiHub.isWaitingForHubLogin}
        loadingText={
          aiHub.isWaitingForHubLogin
            ? t("ai_hub_login_waiting_button")
            : undefined
        }
        data-testid="UseAiHubBudgetBtn"
      >
        <MdVpnKey />{" "}
        {aiHub.isUsingAiHubBudget
          ? t("stop_using_ai_hub_budget")
          : t("use_ai_hub_budget")}
      </Button>
      <AiHubLoginStatus
        cancelHubLogin={aiHub.cancelHubLogin}
        isWaitingForHubLogin={aiHub.isWaitingForHubLogin}
        needsHubLogin={aiHub.needsHubLogin}
        openLoginPopup={aiHub.openLoginPopup}
      />
    </>
  );
}

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

interface UserInformationPopoverProps {
  openai: OpenAIOptions;
  setOptions: GlobalActions["setOptions"];
  user: { avatar?: string | null; email?: string; name?: string } | null;
}

function UserInformationPopover({
  openai,
  setOptions,
  user,
}: UserInformationPopoverProps) {
  const { t } = useTranslation();
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const { load: loadAiHubBudget, ...aiHubBudget } = useAiHubBudget();
  const aiHub = useAiHubActivation({
    openai,
    setOptions,
    user,
    onActivated: () => void loadAiHubBudget(),
  });

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => setInstallPrompt(null);

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  async function installApp() {
    if (!installPrompt) return;

    const prompt = installPrompt;
    setInstallPrompt(null);
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch (error) {
      console.error("Could not prompt to install the K!mpuls app:", error);
      toaster.create({
        title: t("install_app_error"),
        duration: 5000,
        type: "error",
      });
    }
  }

  return (
    <>
      <AiHubTermsDialog {...aiHub.termsDialogProps} />
      <Popover.Root
        lazyMount
        onOpenChange={(event) => {
          if (event.open) {
            void loadAiHubBudget();
          }
        }}
      >
        <Popover.Trigger
          data-testid="UserInformationBtn"
          aria-label={t("User information")}
          title={t("User information")}
        >
          <Avatar.Root size="sm">
            <Avatar.Fallback name={user?.name} />
            <Avatar.Image src={user?.avatar ?? undefined} alt="" />
          </Avatar.Root>
        </Popover.Trigger>
        <Popover.Positioner>
          <Popover.Content data-testid="UserInformation">
            <Popover.Arrow />
            <Popover.Body>
              <Popover.Title fontWeight="bold" paddingBlockEnd="15px">
                {t("User information")}
              </Popover.Title>
              <Stack gap={2}>
                <Text>{user?.name}</Text>
                <Text>{user?.email}</Text>
                {aiHub.isUsingAiHubBudget && (
                  <AiHubBudgetSection {...aiHubBudget} />
                )}
                <AiHubBudgetButton aiHub={aiHub} />
                {installPrompt && (
                  <Button
                    colorPalette="blue"
                    onClick={() => void installApp()}
                    data-testid="InstallAppBtn"
                  >
                    <LuDownload /> {t("install_app")}
                  </Button>
                )}
                <Button colorPalette="blue" onClick={logout}>
                  {t("logout")}
                </Button>
              </Stack>
            </Popover.Body>
          </Popover.Content>
        </Popover.Positioner>
      </Popover.Root>
    </>
  );
}

interface HeaderActionListProps {
  downloadThread: GlobalActions["downloadThread"];
  onAction: VoidFunction;
  open: boolean;
  openai: OpenAIOptions;
  setOptions: GlobalActions["setOptions"];
  showSettings: GlobalActions["showSettings"];
  user: Record<string, unknown> | null;
}

function HeaderActionList({
  downloadThread,
  onAction,
  open,
  openai,
  setOptions,
  showSettings,
  user,
}: HeaderActionListProps) {
  const { t } = useTranslation();
  const { options, vaultReady } = useGlobal();

  const handleClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest?.("[data-header-action-label]")) return;

    // Rows that open a popup (menu/dialog/popover) must not collapse the sheet.
    // The popup is anchored to a trigger inside the sheet, and a `display: none`
    // sheet would zero out that trigger's box, so the popup would open without a
    // usable position. Keeping the sheet laid out mirrors the desktop toolbar,
    // where the action list stays visible while a popup is open.
    const isPopupInteraction = target?.closest?.(
      '[data-scope="menu"], [data-scope="dialog"], [data-scope="popover"]'
    );
    if (isPopupInteraction) return;
    onAction();
  };

  return (
    <div
      id="mobile-chat-header-actions"
      className={chatStyles["header-action-items"]}
      data-open={open}
      onClickCapture={handleClickCapture}
    >
      <HeaderActionItem label={t("chat_options")}>
        <ChatOptionsMenu openai={openai} setOptions={setOptions} user={user} />
      </HeaderActionItem>
      <HeaderActionItem label={t("chat_history")}>
        <MessageMenu />
      </HeaderActionItem>
      {options.general.zkStorage && vaultReady && (
        <HeaderActionItem label={t("share_chat")}>
          <ChatShareDialog />
        </HeaderActionItem>
      )}
      {openai.mode === "assistant" && (
        <HeaderActionItem label={t("chat_settings")}>
          <AssistantSettingsButton
            mode={openai.mode}
            showSettings={showSettings}
          />
        </HeaderActionItem>
      )}
      <HeaderActionItem label={t("download_thread")}>
        <DownloadThreadMenu downloadThread={downloadThread} />
      </HeaderActionItem>
      <HeaderActionItem label={t("open_issue")}>
        <GitHubMenu />
      </HeaderActionItem>
      <HeaderActionItem label={t("usage_information")}>
        <UsageInformationDialog />
      </HeaderActionItem>
    </div>
  );
}

type MobileHeaderActionsProps = Omit<
  HeaderActionListProps,
  "onAction" | "open"
>;

function MobileHeaderActions(props: MobileHeaderActionsProps) {
  const [open, setOpen] = useState(false);
  const actionMenuRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();

  useEffect(() => {
    if (!open) return;

    const isInsidePopup = (target: EventTarget | null) =>
      target instanceof Element &&
      !!target.closest(
        '[data-scope="menu"], [data-scope="dialog"], [data-scope="popover"]'
      );

    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target as Node;
      // Submenus and dialogs are portalled out of the sheet, so a pointerdown
      // inside them is not a click on the sheet backdrop and must not close it.
      if (actionMenuRef.current?.contains(target) || isInsidePopup(target)) {
        return;
      }
      setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  const { user, ...actionProps } = props;

  return (
    <div className={chatStyles["header-action-menu"]} ref={actionMenuRef}>
      <IconButton
        className={chatStyles["mobile-more-button"]}
        variant="ghost"
        aria-label={t("more_actions")}
        aria-expanded={open}
        aria-controls="mobile-chat-header-actions"
        title={t("more_actions")}
        data-tour="mobile-header-actions-trigger"
        onClick={() => setOpen((wasOpen) => !wasOpen)}
      >
        <LuEllipsis />
      </IconButton>
      <HeaderActionList
        {...actionProps}
        open={open}
        onAction={() => setOpen(false)}
        user={user}
      />
      <div className={chatStyles["header-user-info"]}>
        <UserInformationPopover
          openai={props.openai}
          setOptions={props.setOptions}
          user={user}
        />
      </div>
    </div>
  );
}

interface MessageHeaderProps {
  onOpenNavigation?: VoidFunction;
  mobileNavigationOpen?: boolean;
}

export function MessageHeader({
  onOpenNavigation,
  mobileNavigationOpen = false,
}: MessageHeaderProps) {
  const { setOptions, newChat, downloadThread, showSettings, options, user } =
    useGlobal();
  const { message } = useMessage();
  const { apps, category } = useApps();

  return (
    <HStack
      as="header"
      className={chatStyles["chat-header"]}
      borderBottomWidth="1px"
      justifyContent="space-between"
      gap={1}
      data-testid="ChatHeader"
    >
      <ToolbarToggleButton
        onOpenNavigation={onOpenNavigation}
        navigationOpen={mobileNavigationOpen}
      />
      <HeaderTitleBlock title={message.title} messages={message.messages} />
      <NewChatMenu apps={apps} category={category} newChat={newChat} />
      <MobileHeaderActions
        openai={options.openai}
        setOptions={setOptions}
        user={user}
        showSettings={showSettings}
        downloadThread={downloadThread}
      />
    </HStack>
  );
}
