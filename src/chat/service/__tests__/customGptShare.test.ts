import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CustomGptShareError,
  consumeCustomGptShareParams,
  createCustomGptShareLink,
  fitsCustomGptShareLink,
  redeemCustomGptShareLink,
  restorePendingCustomGptShare,
  revokeCustomGptShareLink,
} from "../customGptShare";
import { PENDING_GPT_SHARE_KEY } from "../../utils/loginRetry";
import { serializeCustomGpt } from "../../utils/customGptTransfer";
import {
  encryptChatData,
  generateChatKey,
} from "../../utils/zeroKnowledgeCrypto";

function jsonResponse(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
    ...init,
  });
}

const exportData = serializeCustomGpt(
  {
    id: "gpt-1",
    name: "Mathe-Tutor",
    systemPrompt: "Geheimer Prompt",
    model: "gpt-6-luna",
  },
  [],
  new Date("2026-12-04T10:00:00.000Z"),
);
const pageUrl = "https://kimpuls.example/chat?tab=1";
const expiresAt = "2026-12-11T10:00:00.000Z";

/** Reads token and key from a share link, like the app does on opening it. */
function linkParams(url: string) {
  const fragment = new URLSearchParams(new URL(url).hash.slice(1));
  return {
    token: fragment.get("gptShare") ?? "",
    key: fragment.get("gptKey") ?? "",
  };
}

describe("custom GPT share links", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uploads only ciphertext and puts the key into the fragment", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ token: "tok123", expiresAt }));

    const link = await createCustomGptShareLink(exportData, 7, pageUrl);

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/api\/zk\/gpt-shares$/);
    expect(init.method).toBe("POST");
    const body = JSON.parse(init.body);
    expect(Object.keys(body).sort()).toEqual([
      "ciphertext",
      "expiresInDays",
      "iv",
    ]);
    expect(body.expiresInDays).toBe(7);
    // Neither the prompt nor the key reach the server.
    expect(init.body).not.toContain("Geheimer Prompt");
    expect(init.body).not.toContain(linkParams(link.url).key);

    expect(link.token).toBe("tok123");
    expect(link.expiresAt).toBe(expiresAt);
    expect(new URL(link.url).search).toBe("");
    expect(linkParams(link.url).token).toBe("tok123");
  });

  it("round-trips a GPT through a link", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ token: "tok123", expiresAt }),
    );
    const link = await createCustomGptShareLink(exportData, 1, pageUrl);
    const uploaded = JSON.parse(fetchMock.mock.calls[0][1].body);
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        ciphertext: uploaded.ciphertext,
        iv: uploaded.iv,
        expiresAt,
      }),
    );

    const { token, key } = linkParams(link.url);
    const redeemed = await redeemCustomGptShareLink(token, key, "new-id");

    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
      token: "tok123",
    });
    expect(redeemed.gpt).toMatchObject({
      id: "new-id",
      name: "Mathe-Tutor",
      systemPrompt: "Geheimer Prompt",
      model: "gpt-6-luna",
    });
    expect(redeemed.expiresAt).toBe(expiresAt);
  });

  it("reports a missing backend as unavailable", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 404 }));

    await expect(
      createCustomGptShareLink(exportData, 7, pageUrl),
    ).rejects.toMatchObject({ code: "unavailable" });
  });

  it("reports expired or revoked links as not found", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        { error: { code: "not_found", message: "Not found" } },
        { status: 404 },
      ),
    );

    await expect(
      redeemCustomGptShareLink("gone", "key", "new-id"),
    ).rejects.toBeInstanceOf(CustomGptShareError);
    await expect(
      redeemCustomGptShareLink("gone", "key", "new-id"),
    ).rejects.toMatchObject({ code: "not_found" });
  });

  it("rejects a link with the wrong key", async () => {
    // Two links for the same GPT get two different keys.
    fetchMock.mockResolvedValueOnce(jsonResponse({ token: "tokA", expiresAt }));
    await createCustomGptShareLink(exportData, 7, pageUrl);
    const uploadedA = JSON.parse(fetchMock.mock.calls[0][1].body);
    fetchMock.mockResolvedValueOnce(jsonResponse({ token: "tokB", expiresAt }));
    const linkB = await createCustomGptShareLink(exportData, 7, pageUrl);

    // Redeeming link A with the key of link B must fail.
    fetchMock.mockResolvedValueOnce(jsonResponse({ ...uploadedA, expiresAt }));
    await expect(
      redeemCustomGptShareLink("tokA", linkParams(linkB.url).key, "new-id"),
    ).rejects.toMatchObject({ code: "invalid_link" });
  });

  it("knows whether the encrypted GPT fits into a link", async () => {
    const key = await generateChatKey();
    const withPrompt = (systemPrompt: string) => ({
      ...exportData,
      gpt: { ...exportData.gpt, systemPrompt },
    });
    const emptyBytes = JSON.stringify(withPrompt("")).length;
    // 64 KiB of base64url hold 49152 bytes, 16 of them are the AES-GCM tag.
    const available = 49152 - 16 - emptyBytes;

    // An umlaut counts as two bytes.
    const largest = withPrompt("ü" + "a".repeat(available - 2));
    expect((await encryptChatData(largest, key)).ciphertext).toHaveLength(
      65536,
    );
    expect(fitsCustomGptShareLink(largest)).toBe(true);

    const tooLarge = withPrompt("ü" + "a".repeat(available - 1));
    expect(fitsCustomGptShareLink(tooLarge)).toBe(false);
  });

  it("revokes a link", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await revokeCustomGptShareLink("tok123");

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/api\/zk\/gpt-shares\/revoke$/);
    expect(JSON.parse(init.body)).toEqual({ token: "tok123" });
  });
});

describe("GPT share link fragment", () => {
  beforeEach(() => {
    sessionStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  it("reads the link and removes it from the address bar", () => {
    window.history.replaceState(null, "", "/?tab=1#gptShare=tok123&gptKey=k3y");

    expect(consumeCustomGptShareParams()).toEqual({
      token: "tok123",
      key: "k3y",
    });
    expect(window.location.hash).toBe("");
    expect(window.location.search).toBe("?tab=1");
  });

  it("ignores pages without a GPT link", () => {
    window.history.replaceState(null, "", "/#zkShare=chat");

    expect(consumeCustomGptShareParams()).toBeNull();
    expect(window.location.hash).toBe("#zkShare=chat");
  });

  it("restores a link that was kept across the sign-in", () => {
    sessionStorage.setItem(
      PENDING_GPT_SHARE_KEY,
      "#gptShare=tok123&gptKey=k3y",
    );

    restorePendingCustomGptShare();

    expect(window.location.hash).toBe("#gptShare=tok123&gptKey=k3y");
    expect(sessionStorage.getItem(PENDING_GPT_SHARE_KEY)).toBeNull();
  });
});
