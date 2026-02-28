import { describe, expect, it } from "vitest";

import {
  getLogoPaths,
  isLogoVariant,
  normalizeLogoVariant,
} from "@/lib/site-assets";

describe("site asset helpers", () => {
  it("detects valid logo variants", () => {
    expect(isLogoVariant(1)).toBe(true);
    expect(isLogoVariant(2)).toBe(true);
    expect(isLogoVariant(3)).toBe(true);
    expect(isLogoVariant(0)).toBe(false);
    expect(isLogoVariant(4)).toBe(false);
  });

  it("normalizes invalid variants to default", () => {
    expect(normalizeLogoVariant(2)).toBe(2);
    expect(normalizeLogoVariant(null)).toBe(1);
    expect(normalizeLogoVariant(undefined)).toBe(1);
    expect(normalizeLogoVariant(9)).toBe(1);
  });

  it("maps logo paths for each variant", () => {
    expect(getLogoPaths(1)).toEqual({ normal: "/logo.png", white: "/logo-white.png" });
    expect(getLogoPaths(2)).toEqual({ normal: "/logo2.png", white: "/logo-white2.png" });
    expect(getLogoPaths(3)).toEqual({ normal: "/logo3.png", white: "/logo-white3.png" });
    expect(getLogoPaths(999)).toEqual({ normal: "/logo.png", white: "/logo-white.png" });
  });
});
