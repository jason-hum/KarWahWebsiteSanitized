import { afterEach } from "vitest";

afterEach(() => {
  // Ensure test doubles do not leak across suites.
  process.env.ADMIN_INVITE_PEPPER = undefined;
});
