#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");

const bannedTokens = [
  "H2S 2Z1",
  "CAPTCHA Placeholder",
  "TODO:",
  "...",
];

const messagesDir = path.join(process.cwd(), "messages");
const failures = [];

for (const entry of fs.readdirSync(messagesDir, { withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith(".json")) {
    continue;
  }

  const filePath = path.join(messagesDir, entry.name);
  const contents = fs.readFileSync(filePath, "utf8");

  for (const token of bannedTokens) {
    if (contents.includes(token)) {
      failures.push(`${entry.name}: contains "${token}"`);
    }
  }
}

if (failures.length) {
  console.error("i18n guardrail failed:");
  for (const failure of failures) {
    console.error(failure);
  }
  process.exit(1);
}

console.log("i18n guardrails passed");
