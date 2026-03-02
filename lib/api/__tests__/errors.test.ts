import { beforeEach, describe, expect, it, vi } from "vitest";

const { headersMock, getTranslationsMock } = vi.hoisted(() => ({
  headersMock: vi.fn(),
  getTranslationsMock: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: headersMock,
}));

vi.mock("next-intl/server", () => ({
  getTranslations: getTranslationsMock,
}));

import { getErrorMessages } from "@/lib/api/errors";

describe("getErrorMessages", () => {
  beforeEach(() => {
    headersMock.mockReset();
    getTranslationsMock.mockReset();
  });

  it("prefers x-locale when present", async () => {
    headersMock.mockResolvedValue({
      get: (key: string) => {
        if (key === "x-locale") return "fr-CA";
        if (key === "x-current-locale") return "zh-CN";
        if (key === "accept-language") return "en-US,en;q=0.8";
        return null;
      },
    });

    const t = vi.fn();
    getTranslationsMock.mockResolvedValue(t);

    const result = await getErrorMessages();

    expect(getTranslationsMock).toHaveBeenCalledWith({ locale: "fr", namespace: "errors" });
    expect(result).toBe(t);
  });

  it("falls back to x-current-locale then accept-language", async () => {
    headersMock.mockResolvedValue({
      get: (key: string) => {
        if (key === "x-current-locale") return "zh-Hant";
        if (key === "accept-language") return "en-US,en;q=0.8";
        return null;
      },
    });

    getTranslationsMock.mockResolvedValue(vi.fn());

    await getErrorMessages();

    expect(getTranslationsMock).toHaveBeenCalledWith({ locale: "zh", namespace: "errors" });
  });

  it("defaults to english when no locale headers exist", async () => {
    headersMock.mockResolvedValue({
      get: () => null,
    });

    getTranslationsMock.mockResolvedValue(vi.fn());

    await getErrorMessages();

    expect(getTranslationsMock).toHaveBeenCalledWith({ locale: "en", namespace: "errors" });
  });
});
