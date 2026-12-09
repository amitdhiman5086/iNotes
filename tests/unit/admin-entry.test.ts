import { afterEach, describe, expect, it, vi } from "vitest";
import { verifyTimingSafeSecret } from "@/lib/timing-safe";
import { verifyAdminTrigger } from "@/features/admin/actions/verify-admin-trigger";

describe("verifyTimingSafeSecret", () => {
  it("matches equal trimmed secrets and rejects mismatches or empty values", () => {
    expect(verifyTimingSafeSecret("open-sesame", "open-sesame")).toBe(true);
    expect(verifyTimingSafeSecret(" open-sesame ", "open-sesame")).toBe(true);
    expect(verifyTimingSafeSecret("wrong-secret", "open-sesame")).toBe(false);
    expect(verifyTimingSafeSecret("short", "much-longer-secret")).toBe(false);
    expect(verifyTimingSafeSecret("", "open-sesame")).toBe(false);
    expect(verifyTimingSafeSecret("open-sesame", "")).toBe(false);
    expect(verifyTimingSafeSecret(undefined, "open-sesame")).toBe(false);
    expect(verifyTimingSafeSecret("open-sesame", undefined)).toBe(false);
  });
});

describe("verifyAdminTrigger", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns true only when query matches ADMIN_ENTRY_SECRET", async () => {
    vi.stubEnv("ADMIN_ENTRY_SECRET", "vault-key-99");

    await expect(verifyAdminTrigger("vault-key-99")).resolves.toBe(true);
    await expect(verifyAdminTrigger(" vault-key-99 ")).resolves.toBe(true);
    await expect(verifyAdminTrigger("vault-key-00")).resolves.toBe(false);
    await expect(verifyAdminTrigger("")).resolves.toBe(false);
  });

  it("fails closed when ADMIN_ENTRY_SECRET is unset or blank", async () => {
    vi.stubEnv("ADMIN_ENTRY_SECRET", "");
    await expect(verifyAdminTrigger("anything")).resolves.toBe(false);

    vi.stubEnv("ADMIN_ENTRY_SECRET", "   ");
    await expect(verifyAdminTrigger("   ")).resolves.toBe(false);
  });
});
