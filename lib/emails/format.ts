import "server-only";

const COMPANY_NAME = "Example Trading Co.";
const COMPANY_ADDRESS = "123 Example Street, Example City, ST 00000";
const SUPPORT_EMAIL = "support@example.com";

const SENDER_DISPLAY_NAMES = {
  support: "Example Support",
  noreply: "Example No-Reply",
} as const;

const TEXT_SIGNATURE_LINES = [
  "",
  "Best regards,",
  COMPANY_NAME,
  COMPANY_ADDRESS,
  SUPPORT_EMAIL,
];

export function withStandardFooter(bodyLines: string[]) {
  return [...bodyLines, ...TEXT_SIGNATURE_LINES];
}

export function renderHtmlFooter() {
  return `
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:600px;margin:24px auto 0;">
  <tr>
    <td style="padding:0 24px 24px;font-size:12px;text-align:center;color:#9ca3af;line-height:1.4;">
      <div>${COMPANY_NAME}</div>
      <div>${COMPANY_ADDRESS}</div>
      <div><a href="mailto:${SUPPORT_EMAIL}" style="color:#6b7280;text-decoration:none;">${SUPPORT_EMAIL}</a></div>
    </td>
  </tr>
</table>
`;
}

export type EmailSenderType = keyof typeof SENDER_DISPLAY_NAMES;

export function formatSenderAddress(email: string, type: EmailSenderType) {
  return `${SENDER_DISPLAY_NAMES[type]} <${email}>`;
}
