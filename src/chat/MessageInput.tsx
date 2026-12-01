import React, { BaseSyntheticEvent, useEffect, useRef, useState } from "react";
import { v7 as uuidv7 } from "uuid";
import { useTranslation } from "react-i18next";
import { useCustomGpts, useOptions, useSendKey } from "./hooks";
import { useGlobal } from "./context";
import {
  Button,
  Box,
  HStack,
  IconButton,
  Kbd,
  Stack,
  Textarea,
} from "@chakra-ui/react";
import { Switch } from "../components/ui/switch";
import styles from "./style/message.module.less";
import CodeEditor from "@uiw/react-textarea-code-editor";
import {
  MdOutlineCancel,
  MdOutlineFileUpload,
  MdSend,
} from "react-icons/md";
import { LuEraser } from "react-icons/lu";
import { CiMicrophoneOff, CiMicrophoneOn } from "react-icons/ci";
import { toaster } from "../components/ui/toaster";
import classNames from "classnames";
import { FilePreview, OPFSImage } from "./component";
import { ModelSelector } from "./ModelSelector";
import { getReplacementForRetiredModel } from "./utils/options";
import { resolveCustomGptRequest } from "./utils/customGptSettings";
import {
  ACCEPTED_FILE_TYPES,
  ensureFileName,
  extractFiles,
  isImageFile,
  isPdfFile,
  isSupportedFile,
  PDF_MIME_TYPE,
} from "./utils/attachments";
import type { Attachment } from "./utils/attachments";

export function MessageInput() {
  const {
    setIs,
    sendMessage,
    setMessage,
    setState,
    eventProcessor,
    is,
    chat,
    currentChat,
    options,
    typeingMessage,
    clearTypeing,
  } = useGlobal();
  const { setGeneral, setModel } = useOptions();
  const { t } = useTranslation();
  const { updateCustomGpt } = useCustomGpts();
  const activeChat = chat?.at(currentChat);
  const {
    options: chatOptions,
    customGpt,
    warnings: customGptWarnings,
  } = activeChat
    ? resolveCustomGptRequest(options, activeChat)
    : { options, customGpt: undefined, warnings: [] };
  const dropRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [recognition, setRecognition] = useState(null);
  const [recognitionActive, setRecognitionActive] = useState(false);
  useSendKey(sendMessage, options.general.sendCommand);

  useEffect(() => {
    console.log("MessageBar: eventProcessor: %o", eventProcessor);
  }, [eventProcessor]);

  useEffect(() => {
    const replacement = getReplacementForRetiredModel(options.openai.model);
    if (replacement) {
      setModel({ model: replacement });
    }
  }, [options.openai.model]);

  useEffect(() => {
    const SpeechRecognition =
      globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
    const _recognition = SpeechRecognition ? new SpeechRecognition() : null;
    if (!_recognition) {
      console.warn("SpeechRecognition is not supported in this browser.");
      return;
    }
    setRecognition(_recognition);

    _recognition.onspeechend = () => {
      console.log("MessageBar: recognition speech end");
      setRecognitionActive(false);
    };
    _recognition.onaudioend = () => {
      console.log("MessageBar: recognition audio end");
      setRecognitionActive(false);
    };
    _recognition.onerror = (event) => {
      console.error("MessageBar: recognition error: %o", event);
      setRecognitionActive(false);
    };
  }, []);

  const voiceClasses = classNames(styles.voice, {
    [styles.active]: recognitionActive,
  });

  const handleLinkDrop = (url: string) => {
    if (!typeingMessage.images) {
      typeingMessage.images = [];
    }
    // check if the url is an image
    const proxy =
      import.meta.env.VITE_PROXY_URL || "https://proxy.gawron.cloud/api";
    const fetchUrl = `${proxy}?url=${encodeURIComponent(url)}`;
    fetch(fetchUrl, { method: "GET" })
      .then((response) => {
        if (response.headers.get("content-type")?.startsWith("image")) {
          typeingMessage.images.push({ url, id: uuidv7() });
          setState({ typeingMessage });
        } else {
          toaster.create({
            title: t("not_image"),
            description: t("not_image_description"),
            duration: 5000,
            type: "warning",
          });
        }
      })
      .catch((error) => {
        console.error("Error: %o", error);
        toaster.create({
          title: t("error_occurred"),
          description: "error.message",
          duration: 5000,
          type: "error",
        });
      });
  };

  const persistToOpfs = async (name: string, file: File) => {
    const opfs = await navigator.storage.getDirectory();
    const fileHandle = await opfs.getFileHandle(name, { create: true });
    const writable = await fileHandle.createWritable();
    const buffer = await file.arrayBuffer();
    await writable.write(buffer);
    await writable.close();
  };

  const attachFile = async (
    newMessage: { images: Attachment[]; files: Attachment[] },
    file: File,
    index: number
  ) => {
    if (!isSupportedFile(file)) {
      toaster.create({
        title: t("not_supported_file"),
        description: t("not_supported_file_description"),
        duration: 5000,
        type: "warning",
      });
      return;
    }
    const name = ensureFileName(file, index);
    const id = uuidv7();
    const extension = name.includes(".") ? name.slice(name.lastIndexOf(".")) : "";
    const opfsName = `attachment-${id}${extension}`;
    const isImage = isImageFile(file);
    const isPdf = !isImage && isPdfFile(file);
    try {
      // Keep a local OPFS copy for inline model requests. Encrypted chat sync
      // stores a separate ciphertext copy when zero-knowledge storage is enabled.
      await persistToOpfs(opfsName, file);
    } catch (error) {
      console.error("Error writing file to OPFS: %o", error);
      toaster.create({
        title: t("error_occurred"),
        description: error instanceof Error ? error.message : String(error),
        duration: 5000,
        type: "error",
      });
      return;
    }
    const attachment = {
      name,
      opfsName,
      url: `opfs://${opfsName}`,
      size: file.size,
      lastModified: file.lastModified,
      type: isPdf ? PDF_MIME_TYPE : file.type,
      id,
    };
    (isImage ? newMessage.images : newMessage.files).push(attachment);
    setState({ typeingMessage: newMessage });
  };

  const handleFileDrop = async (files: File[]) => {
    if (files.length === 0) {
      console.warn("No files dropped");
      return;
    }
    const newMessage = typeingMessage ? { ...typeingMessage } : {};
    if (!newMessage.images) {
      newMessage.images = [];
    }
    if (!newMessage.files) {
      newMessage.files = [];
    }
    for (const [index, file] of files.entries()) {
      await attachFile(newMessage, file, index);
    }
  };

  const handleFileInputChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (event.target.files) {
      void handleFileDrop(Array.from(event.target.files));
    }
    // Reset the input value so the same file can be selected again
    event.target.value = "";
  };

  const handleDeleteImage = (index: number) => {
    if (typeingMessage.images) {
      typeingMessage.images.splice(index, 1);
      setState({ typeingMessage: { ...typeingMessage } });
    }
  };

  const handleDeleteFile = (index: number) => {
    if (typeingMessage.files) {
      typeingMessage.files.splice(index, 1);
      setState({ typeingMessage: { ...typeingMessage } });
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLElement>) => {
    event.preventDefault();
    dropRef.current?.classList.remove(styles.dragover);

    const files = extractFiles(event.dataTransfer);
    if (files.length > 0) {
      void handleFileDrop(files);
    } else if (event.dataTransfer.types.includes("text/uri-list")) {
      const url = event.dataTransfer.getData("text/uri-list");
      handleLinkDrop(url);
    } else {
      console.warn("Drop event does not contain a link or file");
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLElement>) => {
    const files = extractFiles(event.clipboardData);
    if (files.length === 0) {
      return;
    }
    // Let the text (if any) be pasted normally, but stop the browser from
    // also inserting a duplicate copy of the pasted image.
    event.preventDefault();
    void handleFileDrop(files);
  };

  const dragHandler = (event: React.DragEvent<HTMLElement>) => {
    event.stopPropagation();
    const isLink = event.dataTransfer.types.includes("text/uri-list");
    // The filename may be unavailable until drop; validate the files then.
    const isFile = event.dataTransfer.types.includes("Files");

    switch (event.type) {
      case "dragenter":
        if (isLink || isFile) {
          event.preventDefault();
          dropRef.current?.classList.add(styles.dragover);
        }
        break;

      case "dragover":
        if (isLink || isFile) {
          event.preventDefault();
        }
        break;

      case "dragleave":
        dropRef.current?.classList.remove(styles.dragover);
        break;

      case "drop":
        handleDrop(event);
        break;
    }
  };

  return (
    <div
      className={styles.bar}
      data-testid="MessageInputBar"
      data-tour="chat-message-input"
    >
      <div
        className={styles.dropzone}
        ref={dropRef}
        data-name="dropzone"
        style={{ pointerEvents: "none" }}
      >
        <input
          type="file"
          multiple
          accept={ACCEPTED_FILE_TYPES}
          aria-hidden="true"
          tabIndex={-1}
          style={{
            position: "absolute",
            width: "100%",
            height: "100%",
            opacity: 0,
            pointerEvents: "auto",
          }}
          ref={fileInputRef}
          onChange={handleFileInputChange}
          onDragOver={dragHandler}
          onDragEnter={dragHandler}
          onDragLeave={dragHandler}
          onDrop={dragHandler}
          data-testid="file-input"
        />
      </div>
      <Stack
        className={styles["bar-inner"]}
        width="100%"
        borderColor={is.inputing ? "blue.500" : "gray.200"}
        borderWidth={1}
        borderStyle="solid"
        borderRadius="md"
        padding={1}
        onDragOver={dragHandler}
        onDragEnter={dragHandler}
      >
        {options.general.codeEditor ? (
          <CodeEditor
            className={styles["code-editor"]}
            language="Python"
            minHeight={96}
            onFocus={() => {
              setIs({ inputing: true });
            }}
            onBlur={() => {
              setIs({ inputing: false });
            }}
            value={typeingMessage?.content || ""}
            placeholder={t("Please enter Python code.")}
            onPaste={handlePaste}
            onChange={(ev) => {
              setMessage(ev.target.value);
            }}
            style={{
              backgroundColor: "var(--chakra-colors-bg)",
              fontFamily:
                "ui-monospace,SFMono-Regular,SF Mono,Consolas,Liberation Mono,Menlo,monospace",
              fontSize: "12pt",
            }}
          />
        ) : (
          <Textarea
            data-testid="ChatTextArea"
            value={typeingMessage?.content || ""}
            onFocus={() => {
              setIs({ inputing: true });
            }}
            onBlur={() => {
              setIs({ inputing: false });
            }}
            variant="outline"
            autoresize
            borderWidth={0}
            outlineWidth={0}
            placeholder={t("Enter something....")}
            aria-label={t("Enter something....")}
            className={styles.textarea}
            onDragOver={dragHandler}
            onDragEnter={dragHandler}
            onPaste={handlePaste}
            onChange={(ev: BaseSyntheticEvent) => {
              setMessage(ev.target.value);
            }}
          />
        )}
        {
          <HStack
            justify={"flex-end"}
            paddingInlineStart={2}
            paddingInlineEnd={2}
            className={styles.attachments}
            gridArea="attachments"
          >
            {typeingMessage?.images?.map((image, index) => {
              return (
                <Box key={image.id || index} position="relative">
                  <OPFSImage src={image.url} alt={image.name} />
                  <IconButton
                    aria-label="Delete image"
                    size="xs"
                    position="absolute"
                    top={0}
                    right={0}
                    colorPalette="red"
                    variant="solid"
                    onClick={() => {
                      handleDeleteImage(index);
                    }}
                    style={{ transform: "translate(50%, -50%)" }}
                    rounded="full"
                  >
                    <MdOutlineCancel />
                  </IconButton>
                </Box>
              );
            })}
            {typeingMessage?.files?.map((file, index) => {
              return (
                <Box key={file.id || index} position="relative">
                  <FilePreview name={file.name} />
                  <IconButton
                    aria-label="Delete file"
                    size="xs"
                    position="absolute"
                    top={0}
                    right={0}
                    colorPalette="red"
                    variant="solid"
                    onClick={() => {
                      handleDeleteFile(index);
                    }}
                    style={{ transform: "translate(50%, -50%)" }}
                    rounded="full"
                  >
                    <MdOutlineCancel />
                  </IconButton>
                </Box>
              );
            })}
          </HStack>
        }
        <HStack
          justify={"flex-end"}
          paddingInlineStart={2}
          paddingInlineEnd={2}
          flexWrap="wrap"
          className={styles["input-controls"]}
        >
          <div className={styles["model-controls"]}>
            <ModelSelector
              customGptName={
                customGpt
                  ? customGpt.name || t("custom_gpt_default_name")
                  : undefined
              }
              customGptWarnings={customGptWarnings}
              customGptAppearance={customGpt}
              openai={chatOptions.openai}
              effort={chatOptions.openai.reasoningEffort}
              onModelChange={(model) => {
                if (customGpt) {
                  updateCustomGpt(customGpt.id, { model });
                } else {
                  setModel({ ...options.openai, model });
                }
              }}
              onEffortChange={(reasoningEffort) => {
                if (customGpt) {
                  updateCustomGpt(customGpt.id, { reasoningEffort });
                } else {
                  setModel({ ...options.openai, reasoningEffort });
                }
              }}
            />
            <Switch
              size="sm"
              colorScheme="blue"
              className={styles["editor-toggle"]}
              checked={options.general.codeEditor}
              onCheckedChange={(ev) => {
                setGeneral({ codeEditor: ev.checked });
              }}
            >
              {t("Code Editor")}
            </Switch>
          </div>
          <HStack className={styles["input-action-buttons"]}>
            <IconButton
              variant="outline"
              aria-label={t("upload_file") || "Upload file"}
              className={styles["upload-button"]}
              onClick={() => {
                fileInputRef.current?.click();
              }}
              data-testid="UploadFileBtn"
              data-tour="chat-file-upload-button"
            >
              <MdOutlineFileUpload />
            </IconButton>
            <IconButton
              variant="ghost"
              className={styles["clear-button"]}
              aria-label={t("clear")}
              title={t("clear")}
              onClick={() => {
                typeingMessage.content = "";
                clearTypeing();
              }}
              data-testid="ClearMessageBtn"
            >
              <LuEraser aria-hidden="true" />
            </IconButton>
            {recognition ? (
              <IconButton
                variant="outline"
                className={classNames(voiceClasses, styles["voice-button"])}
                aria-label={
                  recognitionActive ? t("stop_voice_input") : t("voice_input")
                }
                title={
                  recognitionActive ? t("stop_voice_input") : t("voice_input")
                }
                onClick={() => {
                  if (recognitionActive) {
                    recognition.stop();
                    setRecognitionActive(false);
                  } else {
                    recognition.start();
                    recognition.onresult = (event) => {
                      if (event.results.length > 0) {
                        const result = event.results[0][0];
                        typeingMessage.content =
                          (typeingMessage.content || "") + result.transcript;
                        setMessage(typeingMessage.content);
                      }
                    };
                    setRecognitionActive(true);
                  }
                }}
                data-testid="VoiceMessageBtn"
              >
                {recognitionActive ? <CiMicrophoneOff /> : <CiMicrophoneOn />}
              </IconButton>
            ) : null}
            <Button
              colorPalette={is.thinking ? "gray" : "blue"}
              variant="solid"
              type="submit"
              className={styles["send-button"]}
              aria-label={t("send")}
              disabled={is.thinking || !typeingMessage?.content}
              onClick={() => {
                void sendMessage();
              }}
              data-testid="SendMessageBtn"
            >
              <MdSend className={styles["send-icon"]} aria-hidden="true" />
              <span className={styles["send-label"]}>{t("send")}</span>
              {options.general.codeEditor || (
                <Kbd className={styles["send-shortcut"]} size="sm">
                  {t(options.general.sendCommand)}
                </Kbd>
              )}
            </Button>
          </HStack>
        </HStack>
      </Stack>
    </div>
  );
}
