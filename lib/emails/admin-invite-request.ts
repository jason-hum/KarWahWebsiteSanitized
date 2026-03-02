import "server-only";

import { renderHtmlFooter } from "./format";

type AdminInviteRequestEmailParams = {
  requestedByName: string;
  requestedByEmail: string;
  invitedEmail: string;
  invitedName: string;
  expiresAtLabel: string;
  magicLink: string;
};

function sanitizeLine(value: string) {
  return value.replace(/[\r\n]/g, " ").trim();
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildAdminInviteRequestEmail(
  params: AdminInviteRequestEmailParams
) {
  const requestedByName = escapeHtml(sanitizeLine(params.requestedByName));
  const requestedByEmail = escapeHtml(sanitizeLine(params.requestedByEmail));
  const invitedEmail = escapeHtml(sanitizeLine(params.invitedEmail));
  const invitedName = escapeHtml(sanitizeLine(params.invitedName));
  const expiresAtLabel = escapeHtml(sanitizeLine(params.expiresAtLabel));
  const magicLink = params.magicLink;

  const subject = "Admin Invite Request - Kar Wah Trading";
  const html = `
<!doctype html>
<html lang="en">
  <head>
    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
    <title>Admin Invite Request</title>
  </head>
  <body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background-color:#f5f5f5;">
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f5f5f5;padding:24px 0;">
      <tr>
        <td align="center">
          <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:600px;background-color:#ffffff;border-radius:8px;padding:24px;">
            <tr>
              <td style="font-size:16px;line-height:1.5;color:#111827;">
                <p style="margin:0 0 16px 0;">
                  An admin creation request was submitted and requires inbox approval.
                </p>

                <p style="margin:0 0 12px 0;font-size:14px;color:#374151;">
                  <strong>Requested by:</strong> ${requestedByName} &lt;${requestedByEmail}&gt;
                </p>
                <p style="margin:0 0 12px 0;font-size:14px;color:#374151;">
                  <strong>Invited admin:</strong> ${invitedName} &lt;${invitedEmail}&gt;
                </p>
                <p style="margin:0 0 12px 0;font-size:14px;color:#374151;">
                  <strong>Expires at:</strong> ${expiresAtLabel} (America/Montreal)
                </p>

                <p style="margin:0 0 16px 0;">
                  Use the single-use link below to complete admin creation:
                </p>

                <p style="margin:0 0 24px 0;">
                  <a
                    href="${magicLink}"
                    style="
                      display:inline-block;
                      padding:12px 24px;
                      border-radius:6px;
                      background-color:#111827;
                      color:#ffffff;
                      text-decoration:none;
                      font-weight:600;
                    "
                  >
                    Create Admin Account
                  </a>
                </p>

                <p style="margin:0 0 16px 0;font-size:14px;color:#4b5563;">
                  This link can only be used once and will expire automatically.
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
                <span style="word-break:break-all;color:#6b7280;">${magicLink}</span>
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
