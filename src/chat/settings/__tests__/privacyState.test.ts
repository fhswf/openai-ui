import { describe, it, expect } from "vitest";
import type { VaultCredential } from "../../service/chatVault";
import { getPrivacyState, PrivacyStateInput } from "../privacy/privacyState";

const macbook: VaultCredential = {
  credentialId: "mac",
  name: "MacBook",
  createdAt: "2026-01-01T00:00:00Z",
};
const phone: VaultCredential = {
  credentialId: "phone",
  name: "Smartphone",
  createdAt: "2026-02-01T00:00:00Z",
};

function input(overrides: Partial<PrivacyStateInput> = {}): PrivacyStateInput {
  return {
    userIdentity: "user-1",
    enabled: true,
    keyStatus: "locked",
    hasVault: true,
    credentials: [macbook, phone],
    activeCredentialId: null,
    ...overrides,
  };
}

describe("getPrivacyState", () => {
  it("is unavailable without a university account", () => {
    const state = getPrivacyState(input({ userIdentity: null }));
    expect(state.status).toBe("unavailable");
    expect(state.action).toBeNull();
    expect(state.canDisable).toBe(false);
  });

  it("offers to enable when switched off", () => {
    const state = getPrivacyState(input({ enabled: false, keyStatus: "idle" }));
    expect(state.status).toBe("off");
    expect(state.action).toEqual({ kind: "enable" });
    expect(state.canDisable).toBe(false);
  });

  it("is checking while the key is being loaded", () => {
    for (const keyStatus of ["idle", "checking"] as const) {
      expect(getPrivacyState(input({ keyStatus })).status).toBe("checking");
    }
  });

  it("reports the passkey that unlocked this device", () => {
    const state = getPrivacyState(
      input({ keyStatus: "unlocked", activeCredentialId: "phone" }),
    );
    expect(state.status).toBe("unlocked");
    expect(state.activeCredential).toBe(phone);
    expect(state.action).toBeNull();
    expect(state.canDisable).toBe(true);
  });

  it("asks to set up when the account has no vault yet", () => {
    const state = getPrivacyState(input({ hasVault: false, credentials: [] }));
    expect(state.action).toEqual({ kind: "setUp" });
  });

  it("asks to connect when this site has no passkey", () => {
    const state = getPrivacyState(input({ credentials: [] }));
    expect(state.action).toEqual({ kind: "connect" });
  });

  it("unlocks with the last used passkey", () => {
    const state = getPrivacyState(input({ activeCredentialId: "phone" }));
    expect(state.action).toEqual({ kind: "unlock", credential: phone });
  });

  it("unlocks with the only passkey", () => {
    const state = getPrivacyState(input({ credentials: [macbook] }));
    expect(state.action).toEqual({ kind: "unlock", credential: macbook });
  });

  it("lets the user choose between several passkeys", () => {
    const state = getPrivacyState(input());
    expect(state.action).toEqual({ kind: "choosePasskey" });
  });

  it("ignores a remembered passkey that is no longer registered", () => {
    const state = getPrivacyState(input({ activeCredentialId: "gone" }));
    expect(state.activeCredential).toBeNull();
    expect(state.action).toEqual({ kind: "choosePasskey" });
  });
});
