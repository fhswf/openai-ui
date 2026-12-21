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
import { PENDING_GPT_SHARE_KEY } from "../utils/loginRetry";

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

export interface CustomGptShareLink {
  url: string;
  token: string;
  expiresAt: string;
}

export type RedeemedCustomGpt = CustomGptImport & { expiresAt: string };

const isNotFound = (error: unknown) =>
  error instanceof VaultError && error.status === 404;

/** Limit of the server for the encrypted, base64url encoded GPT. */
const SHARE_LINK_MAX_LENGTH = 64 * 1024;
const AES_GCM_TAG_BYTES = 16;

/** Large skills can exceed the limit; such a GPT can only be shared as a file. */
export function fitsCustomGptShareLink(exportData: CustomGptExport): boolean {
  const bytes = new TextEncoder().encode(JSON.stringify(exportData)).length;
  // base64url turns 3 bytes into 4 characters.
  const encodedLength = Math.ceil(((bytes + AES_GCM_TAG_BYTES) * 4) / 3);
  return encodedLength <= SHARE_LINK_MAX_LENGTH;
}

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

/**
 * Puts a GPT share link back into the address bar after the sign-in redirect,
 * which keeps the fragment in the session storage.
 */
export function restorePendingCustomGptShare(): void {
  try {
    const fragment = sessionStorage.getItem(PENDING_GPT_SHARE_KEY);
    sessionStorage.removeItem(PENDING_GPT_SHARE_KEY);
    const hasLink = (hash: string) =>
      new URLSearchParams(hash.slice(1)).has(GPT_SHARE_TOKEN_PARAM);
    if (!fragment || hasLink(window.location.hash) || !hasLink(fragment)) {
      return;
    }
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${window.location.search}${fragment}`,
    );
  } catch (error) {
    console.warn("Unable to restore the GPT share link after sign-in:", error);
  }
}

/**
 * Reads token and key of a GPT share link and removes them from the address
 * bar right away, so the key does not stay in the history or in screenshots.
 */
export function consumeCustomGptShareParams(): {
  token: string;
  key: string;
} | null {
  const url = new URL(window.location.href);
  const fragment = new URLSearchParams(url.hash.slice(1));
  const token = fragment.get(GPT_SHARE_TOKEN_PARAM);
  if (!token) return null;
  const key = fragment.get(GPT_SHARE_KEY_PARAM) ?? "";
  window.history.replaceState(
    window.history.state,
    "",
    `${url.pathname}${url.search}`,
  );
  return { token, key };
}
