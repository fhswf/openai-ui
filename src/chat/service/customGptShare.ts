/**
 * Encrypted share links for custom GPTs (see docs/custom-gpt-share-links.md).
 * The GPT is encrypted in the browser with a fresh key that only travels in
 * the URL fragment, so the server stores ciphertext it cannot read.
 */
import {
  base64UrlToBuffer,
  bufferToBase64Url,
  decryptChatData,
  encryptChatData,
  generateChatKey,
} from "../utils/zeroKnowledgeCrypto";
import {
  parseCustomGptImport,
  type CustomGptExport,
  type CustomGptImport,
} from "../utils/customGptTransfer";
import { chatVault, VaultError } from "./chatVault";

export const CUSTOM_GPT_SHARE_EXPIRY_DAYS = [1, 7, 30] as const;
export type CustomGptShareExpiryDays =
  (typeof CUSTOM_GPT_SHARE_EXPIRY_DAYS)[number];

/** Names of the URL fragment parameters of a GPT share link. */
export const GPT_SHARE_TOKEN_PARAM = "gptShare";
export const GPT_SHARE_KEY_PARAM = "gptKey";

export type CustomGptShareErrorCode =
  | "unavailable" // the backend does not offer GPT links yet
  | "not_found" // unknown, revoked or expired link
  | "invalid_link"; // the key in the link does not fit

export class CustomGptShareError extends Error {
  constructor(public readonly code: CustomGptShareErrorCode) {
    super(`Custom GPT share link failed: ${code}`);
    this.name = "CustomGptShareError";
  }
}

export type CustomGptShareLink = {
  url: string;
  token: string;
  expiresAt: string;
};

export type RedeemedCustomGpt = CustomGptImport & { expiresAt: string };

const isNotFound = (error: unknown) =>
  error instanceof VaultError && error.status === 404;

/** Encrypts the exported GPT, uploads the ciphertext and builds the link. */
export async function createCustomGptShareLink(
  exportData: CustomGptExport,
  expiresInDays: CustomGptShareExpiryDays,
  pageUrl: string = window.location.href,
): Promise<CustomGptShareLink> {
  const key = await generateChatKey();
  const encrypted = await encryptChatData(exportData, key);

  let share;
  try {
    share = await chatVault.createGptShare({ ...encrypted, expiresInDays });
  } catch (error) {
    if (isNotFound(error)) throw new CustomGptShareError("unavailable");
    throw error;
  }

  const rawKey = await crypto.subtle.exportKey("raw", key);
  const url = new URL(pageUrl);
  url.search = "";
  // The fragment is never sent to the server, so the key stays private.
  url.hash = new URLSearchParams({
    [GPT_SHARE_TOKEN_PARAM]: share.token,
    [GPT_SHARE_KEY_PARAM]: bufferToBase64Url(rawKey),
  }).toString();

  return {
    url: url.toString(),
    token: share.token,
    expiresAt: share.expiresAt,
  };
}

/** Loads, decrypts and validates a shared GPT. It gets a new local ID. */
export async function redeemCustomGptShareLink(
  token: string,
  keyBase64Url: string,
  newId: string,
): Promise<RedeemedCustomGpt> {
  let shared;
  try {
    shared = await chatVault.redeemGptShare(token);
  } catch (error) {
    if (isNotFound(error)) throw new CustomGptShareError("not_found");
    throw error;
  }

  let data: unknown;
  try {
    const key = await crypto.subtle.importKey(
      "raw",
      base64UrlToBuffer(keyBase64Url),
      { name: "AES-GCM" },
      false,
      ["decrypt"],
    );
    data = await decryptChatData(shared, key);
  } catch {
    throw new CustomGptShareError("invalid_link");
  }

  // Same checks as a file import: nothing in the link is trusted.
  return {
    ...parseCustomGptImport(JSON.stringify(data), newId),
    expiresAt: shared.expiresAt,
  };
}

export async function revokeCustomGptShareLink(token: string): Promise<void> {
  await chatVault.revokeGptShare(token);
}
