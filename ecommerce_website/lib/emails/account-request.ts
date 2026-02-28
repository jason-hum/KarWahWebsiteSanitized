import "server-only";

import { renderHtmlFooter, withStandardFooter } from "./format";

type AccountRequestEmailParams = {
  name: string;
  email: string;
  company: string;
  note?: string | null;
  submittedAt?: Date;
};

function sanitizeLine(value: string) {
  return value.replace(/[\r\n]/g, " ").trim();
}

function formatNote(note?: string | null) {
  const trimmed = note?.trim();
  return trimmed ? trimmed : "-";
}

export function buildAccountRequestNotificationEmail(params: AccountRequestEmailParams) {
  const company = sanitizeLine(params.company || "Unknown company");
  const subject = sanitizeLine(`Account request - ${company}`).slice(0, 120);
  const submittedAt = (params.submittedAt ?? new Date()).toISOString();

  const lines = [
    "Account request received",
    "",
    `Name: ${sanitizeLine(params.name || "Unknown")}`,
    `Email: ${sanitizeLine(params.email || "Unknown")}`,
    `Company: ${company}`,
    `Note: ${formatNote(params.note)}`,
    `Submitted: ${submittedAt}`,
  ];

  const text = withStandardFooter(lines).join("\n");

  return { subject, text };
}

export function buildAccountRequestConfirmationEmail(params: AccountRequestEmailParams) {
  const name = sanitizeLine(params.name || "there");
  const company = sanitizeLine(params.company || "your company");

  const subject = "We received your account request";
  const lines = [
    `Hi ${name},`,
    "",
    `Thanks for requesting an account for ${company}. We received your request and will review it shortly.`,
    "If we need more details, we will reach out using this email address.",
    "",
    "If you did not submit this request, you can ignore this message.",
  ];

  const text = withStandardFooter(lines).join("\n");

  return { subject, text };
}

export function buildAccountApprovalEmail(params: {
  name: string;
  activationLink: string;
  activationDays: number;
}) {
  const name = sanitizeLine(params.name || "there");
  const subject = "Your Kar Wah Account is Approved — Activate Access";

  const html = `
<!doctype html>
<html lang="en">
  <head>
    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
    <title>Your Kar Wah Account Is Approved — Activate Access</title>
  </head>
  <body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background-color:#f5f5f5;">
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f5f5f5;padding:24px 0;">
      <tr>
        <td align="center">
          <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:600px;background-color:#ffffff;border-radius:8px;padding:24px;">
            <tr>
              <td style="font-size:16px;line-height:1.5;color:#111827;">
                <p style="margin:0 0 16px 0;">Hi ${name},</p>

                <p style="margin:0 0 16px 0;">
                  Your account request for Kar Wah Trading has been approved.
                </p>

                <p style="margin:0 0 16px 0;">
                  To start using your account, please activate your login using the secure link below:
                </p>

                <p style="margin:0 0 24px 0;">
                  <a
                    href="${params.activationLink}"
                    style="
                      display:inline-block;
                      padding:10px 18px;
                      border-radius:6px;
                      background-color:#111827;
                      color:#ffffff;
                      text-decoration:none;
                      font-weight:600;
                    "
                  >
                    Activate Access
                  </a>
                </p>

                <p style="margin:0 0 16px 0;font-size:14px;color:#4b5563;">
                  For security, this link works once and expires in ${params.activationDays} days.
                </p>

                <p style="margin:0 0 16px 0;font-size:14px;color:#4b5563;">
                  If you do not activate within ${params.activationDays} days, you will need to submit a new account request.
                </p>

                <p style="margin:0 0 16px 0;">
                  After activation, you will be able to:
                </p>

                <ul style="margin:0 0 16px 20px;padding:0;font-size:14px;color:#111827;">
                  <li>Sign in to your dashboard</li>
                  <li>Browse the full catalog</li>
                  <li>Place and track orders</li>
                  <li>Manage account details</li>
                </ul>

                <p style="margin:0 0 16px 0;font-size:14px;color:#4b5563;">
                  If you did not request this account, you can ignore this email.
                </p>

                <p style="margin:0 0 4px 0;">Best regards,</p>
                <p style="margin:0 0 4px 0;">Kar Wah Trading Co. Ltd.</p>
              </td>
            </tr>
          </table>

          <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:600px;margin-top:12px;">
            <tr>
              <td style="text-align:center;font-size:12px;color:#9ca3af;">
                If the button above does not work, copy and paste this link into your browser:
                <br />
                <span style="word-break:break-all;">${params.activationLink}</span>
              </td>
            </tr>
          </table>

          ${renderHtmlFooter()}

        </td>
      </tr>
    </table>
  </body>
</html>
  `;

  return { subject, html };
}
