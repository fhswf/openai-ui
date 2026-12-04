import React from "react";
import * as Sentry from "@sentry/react";
import { ErrorBoundary } from "react-error-boundary";
import {
  Alert,
  Button,
  Center,
  Grid,
  GridItem,
  Heading,
  HStack,
  Text,
} from "@chakra-ui/react";
import { Toaster, toaster } from "../components/ui/toaster";
import { ChatMessage } from "./ChatMessage";
import { MessageHeader } from "./MessageHeader";
import { ChatSideBar } from "./ChatSideBar";
import { classnames } from "../components/utils";
import { useGlobal } from "./context";

import styles from "./style/chat.module.less";
import "./style.less";

import { Config } from "./Config";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import smartypants from "remark-smartypants";
import { useTranslation } from "react-i18next";
import { t } from "i18next";
import { useColorMode } from "../components/ui/color-mode";
import { MessageInput } from "./MessageInput";
import {
  ATTR_ERROR_TYPE,
  ATTR_EXCEPTION_MESSAGE,
  ATTR_EXCEPTION_STACKTRACE,
} from "@opentelemetry/semantic-conventions";
import { logger, SeverityNumber } from "./utils/instrumentation";

import { ErrorFallback } from "./ErrorFallback";
import { ShareTargetHandler } from "./ShareTargetHandler";
import { ZkChatShareHandler } from "./ZkChatShareHandler";
import { CustomGptShareHandler } from "./CustomGptShareHandler";
import { FeatureTourMenu } from "./tours/FeatureTourMenu";
import { FeatureTourOverlay } from "./tours/FeatureTourOverlay";

export default function Chat() {
  const { is, options, user } = useGlobal();
  const { t } = useTranslation();
  const { setColorMode } = useColorMode();
  const [mobileNavigationOpen, setMobileNavigationOpen] = React.useState(false);
  const chatStyle = is?.fullScreen ? styles.full : styles.normal;

  React.useEffect(() => {
    setColorMode(options.general.theme === "dark" ? "dark" : "light");
  }, [options.general.theme, setColorMode]);

  React.useEffect(() => {
    const originalOnError = globalThis.onerror;

    globalThis.onerror = function (message, source, lineno, colno, error) {
      const errorMessage =
        typeof message === "string"
          ? message
          : (message as ErrorEvent)?.message || "Unknown Error";

      logger.emit({
        severityNumber: SeverityNumber.ERROR,
        severityText: "ERROR",
        body: {
          message: errorMessage,
          source,
          lineno,
          colno,
          stack: error?.stack?.toString(),
        },
        attributes: {
          [ATTR_ERROR_TYPE]: "exception",
          [ATTR_EXCEPTION_MESSAGE]: error?.message?.toString() || errorMessage,
          [ATTR_EXCEPTION_STACKTRACE]: error?.stack?.toString(),
        },
      });
      console.log("window.onerror: %o %o", error, error?.stack);
      Sentry.captureException(error);
      toaster.create({
        type: "error",
        title: "An Error Occurred",
        description: `${errorMessage}, ${source}, ${lineno}, ${colno}`,
      });
      // Returning false to allow default error handling and propagation to Error Boundaries
      return false;
    };

    return () => {
      globalThis.onerror = originalOnError;
    };
  }, []);

  /**
   * Check if the user is allowed to access the chat
   * @returns {boolean} true if the user is allowed to access the chat
   */
  function checkUser() {
    return user?.affiliations?.["fh-swf.de"];
  }

  const userText = t("user_not_allowed");

  if (!checkUser()) {
    return (
      <div className={classnames(styles.chat, chatStyle)}>
        <MessageHeader />
        <div className={styles.chat_inner}>
          <div className={styles.no_access} data-testid="no-access-message">
            <Markdown remarkPlugins={[remarkGfm, smartypants]}>
              {userText}
            </Markdown>

            <p>Ihre Benutzerdaten lauten:</p>

            <pre>{JSON.stringify(user, null, 2)}</pre>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary fallbackRender={ErrorFallback}>
      <Grid
        className={classnames(styles.chat, styles["chat-layout"], chatStyle)}
      >
        <Toaster />
        <FeatureTourMenu />
        <FeatureTourOverlay />
        <ShareTargetHandler />
        <ZkChatShareHandler />
        <CustomGptShareHandler />

        <GridItem gridArea={"header"}>
          <MessageHeader
            onOpenNavigation={() => setMobileNavigationOpen(true)}
            mobileNavigationOpen={mobileNavigationOpen}
          />
        </GridItem>

        <GridItem
          gridArea={"side"}
          as="aside"
          className={styles["sidebar-column"]}
        >
          <ChatSideBar
            mobileOpen={mobileNavigationOpen}
            onMobileOpenChange={setMobileNavigationOpen}
          />
        </GridItem>

        {is?.config ? (
          <GridItem gridArea="main" overflow="auto" className={styles.main}>
            <Config />
          </GridItem>
        ) : (
          <GridItem
            as="main"
            gridArea={"main"}
            overflow="hidden"
            className={styles.main}
          >
            <ErrorBoundary fallbackRender={ErrorFallback}>
              <div className={styles.chat_content}>
                <ChatMessage />
              </div>
            </ErrorBoundary>
          </GridItem>
        )}

        <GridItem gridArea={"input"} className={styles["input-area"]}>
          <MessageInput />
        </GridItem>
      </Grid>
    </ErrorBoundary>
  );
}
