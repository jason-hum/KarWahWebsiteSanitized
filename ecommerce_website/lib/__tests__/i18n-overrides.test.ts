import { describe, expect, it } from "vitest";

import {
  getI18nCacheTag,
  mergeOverrides,
  validateAllOverrides,
  validateOverride,
} from "@/lib/i18n-overrides.server";

describe("i18n override helpers", () => {
  it("builds deterministic cache tags", () => {
    expect(getI18nCacheTag("en", "home")).toBe("i18n:home:en");
    expect(getI18nCacheTag("fr")).toBe("i18n:home:fr");
  });

  it("merges overrides on top of base messages", () => {
    const merged = mergeOverrides(
      {
        hero_h1: "Old",
        cta_login: "Login",
      },
      [{ key: "hero_h1", value: "New" }]
    );

    expect(merged).toEqual({
      hero_h1: "New",
      cta_login: "Login",
    });
  });

  it("validates key allowlist and max lengths", () => {
    expect(validateOverride("not_allowed", "Value", "en")).toEqual({
      field: "en.not_allowed",
      message: 'Key "not_allowed" is not in the allowlist',
    });

    const tooLongStandard = "x".repeat(301);
    expect(validateOverride("hero_h1", tooLongStandard, "en")).toEqual({
      field: "en.hero_h1",
      message: "Value exceeds max length of 300 characters",
    });

    const tooLongLongField = "x".repeat(1001);
    expect(validateOverride("hero_subhead", tooLongLongField, "en")).toEqual({
      field: "en.hero_subhead",
      message: "Value exceeds max length of 1000 characters",
    });
  });

  it("requires time pattern for contact_hours_value in fr and zh", () => {
    expect(validateOverride("contact_hours_value", "horaire sans heure", "fr")).toEqual({
      field: "fr.contact_hours_value",
      message: "Must contain time format (e.g. 9:00)",
    });

    expect(validateOverride("contact_hours_value", "", "fr")).toBeNull();
    expect(validateOverride("contact_hours_value", "   ", "zh")).toBeNull();
    expect(validateOverride("contact_hours_value", "Mon-Fri 9:00 - 5:00", "fr")).toBeNull();
    expect(validateOverride("contact_hours_value", "Mon-Fri 9:00 - 5:00", "zh")).toBeNull();
    expect(validateOverride("contact_hours_value", "No times", "en")).toBeNull();
  });

  it("collects validation errors across payload entries", () => {
    const errors = validateAllOverrides([
      { locale: "en", key: "hero_h1", value: "ok" },
      { locale: "fr", key: "not_allowed", value: "bad" },
      { locale: "zh", key: "contact_hours_value", value: "无时间" },
    ]);

    expect(errors).toHaveLength(2);
    expect(errors[0]?.field).toBe("fr.not_allowed");
    expect(errors[1]?.field).toBe("zh.contact_hours_value");
  });
});
