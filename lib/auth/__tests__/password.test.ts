import { describe, expect, it } from "vitest";

import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  getPasswordRequirementStatus,
  isPasswordValid,
} from "@/lib/auth/password";

describe("password policy", () => {
  it("reports all requirement flags for a valid password", () => {
    const status = getPasswordRequirementStatus("Abcd1234");

    expect(status).toEqual({
      minLength: true,
      maxLength: true,
      hasLetter: true,
      hasNumber: true,
      asciiOnly: true,
    });
  });

  it("fails min length and number checks when missing", () => {
    const tooShort = "Ab1";
    const status = getPasswordRequirementStatus(tooShort);

    expect(tooShort.length).toBeLessThan(PASSWORD_MIN_LENGTH);
    expect(status.minLength).toBe(false);
    expect(status.hasLetter).toBe(true);
    expect(status.hasNumber).toBe(true);
  });

  it("fails max length when password is too long", () => {
    const longPassword = `Ab${"1".repeat(PASSWORD_MAX_LENGTH)}`;
    const status = getPasswordRequirementStatus(longPassword);

    expect(longPassword.length).toBeGreaterThan(PASSWORD_MAX_LENGTH);
    expect(status.maxLength).toBe(false);
  });

  it("fails asciiOnly for unicode passwords", () => {
    const status = getPasswordRequirementStatus("Abc123🙂");
    expect(status.asciiOnly).toBe(false);
  });

  it("validates complete policy in one boolean", () => {
    expect(isPasswordValid("Abcd1234")).toBe(true);
    expect(isPasswordValid("abcdefgh")).toBe(false);
    expect(isPasswordValid("12345678")).toBe(false);
    expect(isPasswordValid("abc123🙂")).toBe(false);
  });
});
