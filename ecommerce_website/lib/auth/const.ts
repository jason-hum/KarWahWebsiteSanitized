export const SESSION_COOKIE = "session";
export const SLIDING_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7d (optional)
export const ACTIVATION_TOKEN_TTL_DAYS = 14;
export const ACTIVATION_TOKEN_TTL_MS =
  1000 * 60 * 60 * 24 * ACTIVATION_TOKEN_TTL_DAYS;
export const PASSWORD_RESET_TOKEN_TTL_DAYS = 1;
export const PASSWORD_RESET_TOKEN_TTL_MS =
  1000 * 60 * 60 * 24 * PASSWORD_RESET_TOKEN_TTL_DAYS;
