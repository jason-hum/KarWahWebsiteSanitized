export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 32;

const ASCII_PRINTABLE_REGEX = /^[\x20-\x7E]+$/;

export type PasswordRequirementStatus = {
  minLength: boolean;
  maxLength: boolean;
  hasLetter: boolean;
  hasNumber: boolean;
  asciiOnly: boolean;
};

export function getPasswordRequirementStatus(
  password: string
): PasswordRequirementStatus {
  return {
    minLength: password.length >= PASSWORD_MIN_LENGTH,
    maxLength: password.length <= PASSWORD_MAX_LENGTH,
    hasLetter: /[A-Za-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    asciiOnly: ASCII_PRINTABLE_REGEX.test(password),
  };
}

export function isPasswordValid(password: string): boolean {
  const status = getPasswordRequirementStatus(password);
  return (
    status.minLength &&
    status.maxLength &&
    status.hasLetter &&
    status.hasNumber &&
    status.asciiOnly
  );
}
