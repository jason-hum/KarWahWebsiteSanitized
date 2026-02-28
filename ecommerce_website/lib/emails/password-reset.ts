import "server-only";

import { renderHtmlFooter } from "./format";
import { PASSWORD_RESET_TOKEN_TTL_DAYS } from "../auth/const";

type PasswordResetEmailParams = {
  name?: string | null;
  resetLink: string;
};

function sanitizeLine(value: string) {
  return value.replace(/[\r\n]/g, " ").trim();
}

export function buildPasswordResetEmail(params: PasswordResetEmailParams) {
  const name = sanitizeLine(params.name || "there");
  const resetLink = params.resetLink;

  const subject = "Password Reset Request - Kar Wah Trading";
  const html = `
<!doctype html>
<html lang="en">
  <head>
    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
    <title>Reset Your Password</title>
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
                  We received a request to reset your password for your Kar Wah Trading account.
                </p>

                <p style="margin:0 0 16px 0;">
                  Click the button below to reset your password:
                </p>

                <p style="margin:0 0 24px 0;">
                  <a
                    href="${resetLink}"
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
                    Reset Password
                  </a>
                </p>

                <p style="margin:0 0 16px 0;font-size:14px;color:#4b5563;">
                  This link expires in ${PASSWORD_RESET_TOKEN_TTL_DAYS} days for security.
                </p>

                <p style="margin:0 0 16px 0;font-size:14px;color:#4b5563;">
                  If you did not request this password reset, you can safely ignore this email. Your password will remain unchanged, and you can continue to log in with your current password.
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
                <span style="word-break:break-all;color:#6b7280;">${resetLink}</span>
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
