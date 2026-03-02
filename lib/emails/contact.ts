import "server-only";

import { withStandardFooter } from "./format";

type ContactEmailParams = {
  name: string;
  email: string;
  message: string;
  subject: string;
  company?: string | null;
  phone?: string | null;
  ip?: string | null;
};

function sanitizeLine(value: string) {
  return value.replace(/[\r\n]/g, " ").trim();
}

function formatOptional(value?: string | null) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : "-";
}

export function buildContactNotificationEmail(params: ContactEmailParams) {
  const safeSubject = sanitizeLine(params.subject).slice(0, 120);
  const lines = [
    `from: ${sanitizeLine(params.name)} <${sanitizeLine(params.email)}>`,
    `company: ${formatOptional(params.company)}`,
    `phone: ${formatOptional(params.phone)}`,
    `ip: ${formatOptional(params.ip)}`,
    "",
    params.message,
  ];

  const text = withStandardFooter(lines).join("\n");

  return { subject: safeSubject, text };
}

export function buildContactConfirmationEmail(params: ContactEmailParams) {
  const safeSubject = sanitizeLine(params.subject).slice(0, 120);
  const lines = [
    `Hi ${sanitizeLine(params.name)},`,
    "",
    "Thanks for reaching out! This is a confirmation that we received your message.",
    "",
    `Subject: ${safeSubject}`,
    "",
    "Message:",
    params.message,
    "",
    "We will get back to you soon.",
  ];

  const text = withStandardFooter(lines).join("\n");

  return { subject: "We received your message", text };
}
